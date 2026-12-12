/** The one address the invitation lives at. Share links point here. */
export const INVITE_PATH = '/wedding/invite'

/** True only for the invite path (a trailing slash is allowed). Every other path is a 404. */
export function isInvitePath(pathname: string): boolean {
  return pathname.replace(/\/+$/, '') === INVITE_PATH
}
