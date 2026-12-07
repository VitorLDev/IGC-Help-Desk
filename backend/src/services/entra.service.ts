import { ConfidentialClientApplication } from '@azure/msal-node';
import prisma from '../config/prisma';
import { config } from '../config';
import { generateTokens, verifyAccessToken, type JwtPayload } from '../utils/jwt';
import { getUserById } from './user.service';
import { createAuditLog } from './audit.service';

const provider = 'MICROSOFT_ENTRA_ID';
const scopes = ['openid', 'profile', 'email', 'User.Read'];
let client: ConfidentialClientApplication | undefined;

function getClient() {
  if (!config.entraId.enabled) {
    throw new Error('Autenticação Microsoft não está configurada');
  }

  if (!client) {
    client = new ConfidentialClientApplication({
      auth: {
        clientId: config.entraId.clientId,
        clientSecret: config.entraId.clientSecret,
        authority: `${config.entraId.authority.replace(/\/$/, '')}/${config.entraId.tenantId}`,
      },
    });
  }
  return client;
}

export async function getEntraAuthorizationUrl(state: string, nonce: string) {
  return getClient().getAuthCodeUrl({
    scopes,
    redirectUri: config.entraId.redirectUri,
    state,
    nonce,
    prompt: 'select_account',
  });
}

export async function authenticateEntraCode(code: string, nonce: string) {
  const result = await getClient().acquireTokenByCode({
    code,
    scopes,
    redirectUri: config.entraId.redirectUri,
    nonce,
  });
  const claims = result?.idTokenClaims as {
    nonce?: string;
    tid?: string;
    oid?: string;
    sub?: string;
    email?: string;
    preferred_username?: string;
    upn?: string;
    name?: string;
    groups?: string[];
  } | undefined;

  if (!claims || claims.nonce !== nonce || claims.tid !== config.entraId.tenantId) {
    throw new Error('Token de identidade Microsoft inválido');
  }

  const subject = claims.oid || claims.sub;
  const email = (claims.email || claims.preferred_username || claims.upn || '').trim().toLowerCase();
  if (!subject || !email || !email.includes('@')) {
    throw new Error('A conta Microsoft não contém uma identidade corporativa válida');
  }

  let user = await prisma.user.findFirst({
    where: {
      externalIdentities: {
        some: { provider, tenantId: claims.tid, subject },
      },
    },
  });

  if (!user) {
    const existingAccount = await prisma.user.findUnique({ where: { email } });
    if (existingAccount) {
      throw new Error('A conta já existe; um administrador precisa vinculá-la ao Entra ID');
    }

    const defaultRole = await prisma.role.findUnique({ where: { name: 'BASICO' } });
    if (!defaultRole) {
      throw new Error('Role padrão BASICO não está configurada');
    }

    const groupIds = Array.isArray(claims.groups)
      ? claims.groups.filter((groupId): groupId is string => typeof groupId === 'string')
      : [];
    const mappings = groupIds.length
      ? await prisma.externalGroupRoleMapping.findMany({
          where: { tenantId: claims.tid, groupId: { in: groupIds } },
          select: { roleId: true },
        })
      : [];
    const roleIds = mappings.length
      ? [...new Set(mappings.map(mapping => mapping.roleId))]
      : [defaultRole.id];

    user = await prisma.user.create({
      data: {
        email,
        name: claims.name?.trim() || email,
        source: 'ENTRA_ID',
        entraIdId: subject,
        externalIdentities: {
          create: { provider, tenantId: claims.tid, subject },
        },
        userRoles: {
          create: roleIds.map(roleId => ({ roleId })),
        },
      },
    });
  }

  if (!user.isActive) {
    throw new Error('A conta está desativada');
  }

  const userWithRoles = await getUserById(user.id);
  if (!userWithRoles) {
    throw new Error('Não foi possível carregar o usuário autenticado');
  }

  const roles = userWithRoles.userRoles.map(userRole => userRole.role.name);
  const permissions = userWithRoles.userRoles.flatMap(userRole =>
    userRole.role.permissions.map(rolePermission => rolePermission.permission.name)
  );
  const tokens = generateTokens({
    userId: userWithRoles.id,
    email: userWithRoles.email,
    roles,
    permissions,
  } satisfies JwtPayload);

  await createAuditLog({
    action: 'LOGIN_ENTRA_ID',
    entity: 'User',
    entityId: userWithRoles.id,
    newData: { provider, tenantId: claims.tid },
    userId: userWithRoles.id,
  });

  return { user: userWithRoles, tokens };
}

export async function getActiveUserForAccessToken(token: string) {
  const payload = verifyAccessToken(token);
  if (!payload) return null;

  const user = await getUserById(payload.userId);
  if (!user || !user.isActive) return null;
  return { user, accessToken: token };
}
