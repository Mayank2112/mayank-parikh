/** The invitation's path, relative to the deployed base (e.g. "/" locally, "/mayank-parikh/" on GitHub Pages). */
export const INVITE_PATH = '/wedding/invite'

/**
 * True only for the invite path, under the deployed base, with or without a trailing slash.
 * Every other path is a 404.
 */
export function isInvitePath(pathname: string, base: string = import.meta.env.BASE_URL): boolean {
  const prefix = base.replace(/\/+$/, '')
  const target = `${prefix}${INVITE_PATH}`
  return pathname.replace(/\/+$/, '') === target
}
