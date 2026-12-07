import prisma from '../config/prisma';

export async function getExecutiveMetrics(from: Date, to: Date) {
  const period = { gte: from, lt: to };
  const openStatuses = ['ABERTO', 'EM_TRIAGEM', 'EM_ATENDIMENTO', 'AGUARDANDO_USUARIO', 'AGUARDANDO_TERCEIROS', 'REABERTO'];

  const [
    openTickets,
    closedTickets,
    backlog,
    resolvedTickets,
    slaBreaches,
    slaResolved,
    slaMet,
    satisfaction,
    categoryGroups,
    departmentGroups,
    requesterGroups,
    responseMetrics,
    ticketsByMonth,
    satisfactionByTechnician,
    satisfactionByDepartment,
    satisfactionTrend,
  ] = await Promise.all([
    prisma.ticket.count({ where: { status: { in: openStatuses } } }),
    prisma.ticket.count({ where: { closedAt: period } }),
    prisma.ticket.count({ where: { status: { in: openStatuses } } }),
    prisma.ticket.count({ where: { resolvedAt: period } }),
    prisma.ticketSlaInstance.count({
      where: {
        ticket: { createdAt: period },
        OR: [{ responseBreachedAt: { not: null } }, { resolutionBreachedAt: { not: null } }],
      },
    }),
    prisma.ticketSlaInstance.count({ where: { resolvedAt: period } }),
    prisma.ticketSlaInstance.count({
      where: { resolvedAt: period, resolutionBreachedAt: null },
    }),
    prisma.ticketSatisfaction.aggregate({
      where: { respondedAt: period },
      _avg: { rating: true, nps: true },
      _count: { _all: true },
    }),
    prisma.ticket.groupBy({
      by: ['categoryId'],
      where: { createdAt: period },
      _count: { _all: true },
      orderBy: { _count: { categoryId: 'desc' } },
      take: 5,
    }),
    prisma.ticket.groupBy({
      by: ['departmentId'],
      where: { createdAt: period, departmentId: { not: null } },
      _count: { _all: true },
      orderBy: { _count: { departmentId: 'desc' } },
      take: 5,
    }),
    prisma.ticket.groupBy({
      by: ['requesterId'],
      where: { createdAt: period },
      _count: { _all: true },
      orderBy: { _count: { requesterId: 'desc' } },
      take: 5,
    }),
    prisma.$queryRaw<{ mttaMinutes: number | null; mttrMinutes: number | null }[]>`
      SELECT
        AVG(EXTRACT(EPOCH FROM (s."firstResponseAt" - t."createdAt")) / 60.0)::float AS "mttaMinutes",
        AVG(EXTRACT(EPOCH FROM (s."resolvedAt" - t."createdAt")) / 60.0)::float AS "mttrMinutes"
      FROM tickets t
      LEFT JOIN ticket_sla_instances s ON s."ticketId" = t.id
      WHERE t."createdAt" >= ${from} AND t."createdAt" < ${to}
    `,
    prisma.$queryRaw<{ month: string; total: number }[]>`
      SELECT to_char(date_trunc('month', "createdAt"), 'YYYY-MM') AS month, COUNT(*)::int AS total
      FROM tickets
      WHERE "createdAt" >= ${from} AND "createdAt" < ${to}
      GROUP BY date_trunc('month', "createdAt")
      ORDER BY date_trunc('month', "createdAt")
    `,
    prisma.ticketSatisfaction.groupBy({
      by: ['technicianId'],
      where: { respondedAt: period, technicianId: { not: null } },
      _avg: { rating: true, nps: true },
      _count: { _all: true },
      orderBy: { _avg: { rating: 'desc' } },
      take: 10,
    }),
    prisma.$queryRaw<{ name: string; averageRating: number; averageNps: number | null; responses: number }[]>`
      SELECT d.name,
        AVG(s.rating)::float AS "averageRating",
        AVG(s.nps)::float AS "averageNps",
        COUNT(*)::int AS responses
      FROM ticket_satisfactions s
      JOIN tickets t ON t.id = s."ticketId"
      JOIN departments d ON d.id = t."departmentId"
      WHERE s."respondedAt" >= ${from} AND s."respondedAt" < ${to}
      GROUP BY d.id, d.name
      ORDER BY AVG(s.rating) DESC
      LIMIT 10
    `,
    prisma.$queryRaw<{ month: string; averageRating: number; averageNps: number | null; responses: number }[]>`
      SELECT to_char(date_trunc('month', "respondedAt"), 'YYYY-MM') AS month,
        AVG(rating)::float AS "averageRating",
        AVG(nps)::float AS "averageNps",
        COUNT(*)::int AS responses
      FROM ticket_satisfactions
      WHERE "respondedAt" >= ${from} AND "respondedAt" < ${to}
      GROUP BY date_trunc('month', "respondedAt")
      ORDER BY date_trunc('month', "respondedAt")
    `,
  ]);

  const [categories, departments, requesters, technicians] = await Promise.all([
    prisma.ticketCategory.findMany({ where: { id: { in: categoryGroups.map(row => row.categoryId) } } }),
    prisma.department.findMany({ where: { id: { in: departmentGroups.map(row => row.departmentId!).filter(Boolean) } } }),
    prisma.user.findMany({ where: { id: { in: requesterGroups.map(row => row.requesterId) } }, select: { id: true, name: true } }),
    prisma.user.findMany({
      where: { id: { in: satisfactionByTechnician.map(row => row.technicianId!).filter(Boolean) } },
      select: { id: true, name: true },
    }),
  ]);
  const averageTimes = responseMetrics[0];

  return {
    openTickets,
    closedTickets,
    backlog,
    mttaMinutes: averageTimes?.mttaMinutes ?? 0,
    mttrMinutes: averageTimes?.mttrMinutes ?? 0,
    slaCompliance: slaResolved ? slaMet / slaResolved : 0,
    slaBreaches,
    resolvedTickets,
    satisfactionAverage: satisfaction._avg.rating ?? 0,
    npsAverage: satisfaction._avg.nps ?? 0,
    satisfactionResponses: satisfaction._count._all,
    satisfactionTrend,
    satisfactionByDepartment,
    satisfactionByTechnician: satisfactionByTechnician.map(row => ({
      name: technicians.find(technician => technician.id === row.technicianId)?.name || 'Técnico removido',
      averageRating: row._avg.rating ?? 0,
      averageNps: row._avg.nps,
      responses: row._count._all,
    })),
    topCategories: categoryGroups.map(row => ({
      name: categories.find(category => category.id === row.categoryId)?.name || 'Sem categoria',
      count: row._count._all,
    })),
    topDepartments: departmentGroups.map(row => ({
      name: departments.find(department => department.id === row.departmentId)?.name || 'Sem departamento',
      count: row._count._all,
    })),
    topRequesters: requesterGroups.map(row => ({
      name: requesters.find(requester => requester.id === row.requesterId)?.name || 'Usuário removido',
      count: row._count._all,
    })),
    ticketsByMonth,
  };
}
