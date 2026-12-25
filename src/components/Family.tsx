import InvitationReveal from './experience/InvitationReveal'

/** The invitation lines on the Details page, shown together (the welcome gate reveals them one by one). */
export default function Family() {
  return (
    <section id="family" aria-label="Invitation" className="text-center">
      <InvitationReveal />
    </section>
  )
}
