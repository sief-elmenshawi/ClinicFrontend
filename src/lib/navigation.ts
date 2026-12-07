import type { Role } from '../types'

export function protectedHome(role: Role | undefined): string {
  return role === 'Admin' ? '/admin' : role === 'Doctor' ? '/doctor' : '/patient'
}

function matchesRoleRoot(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`) || path.startsWith(`${root}?`)
}

export function resolvePostAuthPath(role: Role, from?: string): string {
  if (from && from.startsWith('/') && !from.startsWith('//') && from !== '/login' && from !== '/register') {
    if (matchesRoleRoot(from, `/${role.toLowerCase()}`)) return from
    if (role === 'Patient' && !matchesRoleRoot(from, '/admin') && !matchesRoleRoot(from, '/doctor')) {
      return from
    }
  }
  return protectedHome(role)
}
