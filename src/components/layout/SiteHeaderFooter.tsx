import { getLectureMediaUrl } from "../../config/assets";

interface SiteHeaderProps {
  courseTitle: string;
  signedInEmail: string | null;
  onSignOut?: () => void;
}

const DEPARTMENT_NAME = "Department of Earth and Environmental Sciences";
const MRU_LOGO_WHITE_URL = getLectureMediaUrl(
  "geog4553",
  "lec03",
  "images",
  "MRU-TripleStack-White.svg"
);
const LAND_ACKNOWLEDGMENT_URL =
  "https://www.mtroyal.ca/AboutMountRoyal/land-acknowledgement.htm";
const ASHOKA_LOGO_URL = "https://www.mtroyal.ca/_files/img/ashokaulogo.png";

export function SiteHeader({
  courseTitle,
  signedInEmail,
  onSignOut,
}: SiteHeaderProps) {
  return (
    <header className="bg-[#003A5F] text-white shadow-sm">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="shrink-0 pr-3 sm:border-r sm:border-white/20">
            <img
              src={MRU_LOGO_WHITE_URL}
              alt="Mount Royal University"
              className="h-12 w-auto"
            />
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-white sm:text-lg">
              {courseTitle}
            </h1>
            <p className="truncate text-sm font-normal text-slate-200 sm:text-[15px]">
              {DEPARTMENT_NAME}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {signedInEmail ? (
            <>
              <div className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white sm:text-sm">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 font-bold text-[#003A5F]">
                  {signedInEmail.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[160px] truncate sm:max-w-none">
                  {signedInEmail}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-[#003A5F] shadow-sm transition hover:bg-slate-100"
              >
                Sign Out
              </button>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-[#083754] text-white">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-3 text-sm leading-5 sm:flex-row sm:justify-between sm:px-6">
        <p className="flex-1">
          Mount Royal University is situated in an ancient and storied place
          within the hereditary lands of the Niitsitapi (Blackfoot), Îyârhe
          Nakoda, Tsuut’ina and Métis Nations.{" "}
          <a
            href={LAND_ACKNOWLEDGMENT_URL}
            target="_blank"
            rel="noreferrer"
            className="font-semibold underline underline-offset-2 hover:text-[#d9a441]"
          >
            Learn more.
          </a>
        </p>
        <img
          src={ASHOKA_LOGO_URL}
          alt="Ashoka U Changemaker Campus"
          className="h-16 w-16 shrink-0 object-contain"
          loading="lazy"
        />
      </div>
    </footer>
  );
}
