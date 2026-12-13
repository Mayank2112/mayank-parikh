/**
 * Ceremony assets. Paths are under public/. All are transparent PNGs cut from the supplied artwork.
 *
 * setup: the Haldi icon from the timeline. It grows into the brass bowl at the start of the ceremony.
 * splash: the turmeric splash that rises from inside the bowl.
 * flower: a marigold bloom, cloned into the falling shower.
 * curtainLeft / curtainRight: the two silk curtain panels.
 * couple: the bride-and-groom visual, not yet used by the overlay.
 */
export const haldiCelebration = {
  setup: 'icons/events/haldi.png',
  splash: 'images/haldi/burst-2.png',
  /** The other splash shapes, rotated through the splashes around the screen. */
  bursts: ['images/haldi/burst-1.png', 'images/haldi/burst-3.png', 'images/haldi/burst-4.png', 'images/haldi/turmeric-splash.png'],
  flower: 'images/haldi/flower.png',
  curtainLeft: 'images/haldi/curtain-left.png',
  curtainRight: 'images/haldi/curtain-right.png',
  couple: 'images/haldi-couple.webp', // [ASSET] see docs/ASSETS.md
}

/**
 * Baarat assets. The ghodi is the timeline icon itself (icons/events/baarat.png), so it starts from the icon.
 * Riders, dhol players and baraatis are optional transparent PNGs, not supplied yet; their slots stay empty until added.
 */
export const baaratAssets = {
  ghodi: 'icons/events/baarat.png',
  /** "Baarat on Wheels" decorated truck. Place the supplied image at this path. */
  djTruck: 'images/baarat/dj-truck.png', // [ASSET]
  rider: 'images/baarat/rider.png', // [ASSET] optional
  dhol: 'images/baarat/dhol.png', // [ASSET] optional
  baraati: 'images/baarat/baraati.png', // [ASSET] optional
}

/**
 * Shadi ceremony assets. The mandap is the Shadi icon artwork (icons/events/shadi.png), so the timeline icon and the mandap match.
 * The bride and groom are optional transparent PNGs, not supplied yet; their slots stay empty until added.
 */
export const shadiAssets = {
  mandap: 'icons/events/shadi.png',
  bride: 'images/shadi/bride.png', // [ASSET] optional, transparent full figure
  groom: 'images/shadi/groom.png', // [ASSET] optional, transparent full figure
}

/**
 * Sangeet Night assets, cut from the supplied artwork (public/images/sangeet/).
 * Curtains are the two panels of the purple set. The microphone and crystal disco ball are transparent PNGs.
 */
export const sangeetAssets = {
  curtainLeft: 'images/sangeet/curtain-left.png',
  curtainRight: 'images/sangeet/curtain-right.png',
  discoBall: 'images/sangeet/disco-ball.png',
  microphone: 'images/sangeet/microphone.png',
  /** Performer cut-outs: transparent PNG, full figure, same scale. Not supplied yet. */
  performerMale: 'images/sangeet/performer-male.png', // [ASSET]
  performerFemale: 'images/sangeet/performer-female.png', // [ASSET]
  couple: 'images/sangeet-couple.webp', // [ASSET] not supplied yet
}
