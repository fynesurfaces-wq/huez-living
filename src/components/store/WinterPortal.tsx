import Image from 'next/image';

/** A small CSS doorway reveal for the winter campaign hero. */
export function WinterPortal() {
  return (
    <div className="winter-portal-wrap relative mx-auto w-full max-w-[29rem] lg:mr-4">
      <div className="winter-portal relative aspect-[4/5] overflow-hidden rounded-t-[48%] rounded-b-[1.5rem] border border-brass-300/60 bg-sage-700 p-2 shadow-[0_28px_90px_rgba(0,0,0,.34)]">
        <div className="winter-portal-scene relative h-full overflow-hidden rounded-t-[48%] rounded-b-[1rem] bg-sage-700">
          <Image src="/banner/lydia-mailloux-Ex9TEVXTrPw-unsplash.jpg" alt="A warm, plant-filled Huez living space dressed for a winter evening" fill priority sizes="(min-width:1024px) 38vw, 82vw" className="object-cover object-center" />
          <div className="winter-glow pointer-events-none absolute inset-0" />
          <div className="winter-snow pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-ink/60 to-transparent" />
          <div className="winter-door winter-door-left" aria-hidden="true"><span /></div>
          <div className="winter-door winter-door-right" aria-hidden="true"><span /></div>
        </div>
      </div>
      <span className="sr-only">Huez Living home decor</span>
    </div>
  );
}
