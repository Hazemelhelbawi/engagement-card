import Image from "next/image";
import { eventConfig } from "@/config/event";
import { PearlSeal, PetalField, RoseSpray } from "@/components/invitation/Botanicals";

type OpeningCoverProps = {
  opening: boolean;
  onOpen: () => void;
};

export function OpeningCover({ opening, onOpen }: OpeningCoverProps) {
  return (
    <section className={`cover${opening ? " is-opening" : ""}`} aria-label="Invitation cover">
      <div className="stage">
        <div className="lining" aria-hidden="true" />

        {eventConfig.invitationArtSrc ? (
          <div className="cover-peek" aria-hidden="true">
            <Image
              src={eventConfig.invitationArtSrc}
              alt=""
              width={612}
              height={437}
              className="cover-peek-art"
            />
          </div>
        ) : null}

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

        <header className="cover-intro">
          <p className="cover-salutation">{eventConfig.coverMessage[0]}</p>
          <p className="cover-quote">
            <span className="cover-quote-lead">{eventConfig.coverMessage[1]}</span>
            <span className="cover-quote-accent">{eventConfig.coverMessage[2]}</span>
          </p>
        </header>

        <div className="cover-crest">
          <p className="cover-names">
            <span>{eventConfig.couple.first}</span>
            <span className="cover-amp">&</span>
            <span>{eventConfig.couple.second}</span>
          </p>
        </div>

        <button type="button" className="seal" onClick={onOpen} disabled={opening} aria-label="Open invitation">
          <PearlSeal />
        </button>

        <div className="cover-lower">
          <div className="cover-action">
            <button type="button" className="open-invitation" onClick={onOpen} disabled={opening}>
              <span className="open-main">{opening ? "Opening" : "Open Invitation"}</span>
              <span className="open-sub">{opening ? "Lifting the Flap" : "Tap to Lift the Flap"}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}