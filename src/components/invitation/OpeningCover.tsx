import { eventConfig } from "@/config/event";
import { PearlSeal, PetalField, RoseRule, RoseSpray } from "@/components/invitation/Botanicals";

type OpeningCoverProps = {
  dateShort: string;
  opening: boolean;
  onOpen: () => void;
};

export function OpeningCover({ dateShort, opening, onOpen }: OpeningCoverProps) {
  return (
    <section className={`cover${opening ? " is-opening" : ""}`} aria-label="Invitation cover">
      <div className="stage">
        <div className="lining" aria-hidden="true" />
        <article className="rising-card" aria-hidden="true">
          {eventConfig.invitationArtSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- client artwork from public/
            <img className="rising-art" src={eventConfig.invitationArtSrc} alt="" />
          ) : (
            <>
              <p className="rising-mark">
                A<i>&</i>M
              </p>
              <p className="rising-names">
                {eventConfig.couple.first}
                <span>&</span>
                {eventConfig.couple.second}
              </p>
              <p className="rising-date">{dateShort}</p>
            </>
          )}
        </article>

        <div className="flaps" aria-hidden="true">
          <div className="flap flap-bottom" />
          <div className="flap flap-left" />
          <div className="flap flap-right" />
          <div className="flap flap-top" />
          <svg className="seams" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 0 L100 100 M100 0 L0 100" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        <RoseSpray className="spray spray-left" />
        <RoseSpray className="spray spray-right" />
        <PetalField />

        <header className="cover-header">
          <p className="cover-kicker">You are invited to the engagement of</p>
          <h1 className="cover-names">
            <span>{eventConfig.couple.first}</span>
            <span className="cover-amp">&</span>
            <span>{eventConfig.couple.second}</span>
          </h1>
          <RoseRule />
        </header>

        <button type="button" className="seal" onClick={onOpen} disabled={opening} aria-label="Open invitation">
          <PearlSeal />
        </button>

        <div className="cover-action">
          <button type="button" className="open-invitation" onClick={onOpen} disabled={opening}>
            <span className="open-main">{opening ? "Opening" : "Open Invitation"}</span>
            <span className="open-sub">{opening ? "Lifting the flap" : "Tap to Lift the Flap"}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
