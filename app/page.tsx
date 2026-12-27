import Image from "next/image";
import PullRequestInput from "../components/pull-request-input";
import ReviewTeam from "../components/review-team";
import prism from "./icon.svg";

export default function Home() {
  return (
    <>
      <header className="flex items-center justify-between gap-4 border-b border-white/10 bg-background/60 px-5 py-4 sm:px-10">
        <div className="flex items-center gap-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
          <Image src={prism} width={32} height={30} alt="" />
          PRism
        </div>
        <p className="flex items-center gap-2 text-xs text-muted sm:text-sm">
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.5"
          >
            <circle cx="10" cy="10" r="8" />
            <ellipse cx="10" cy="10" rx="3.5" ry="8" />
            <path d="M2 10h16" />
          </svg>
          Public repositories only
        </p>
      </header>
      <main className="mx-auto max-w-[928px] px-3 pt-14 pb-16 text-center min-[360px]:px-5 sm:px-8 sm:pt-[clamp(5rem,12vh,9rem)]">
        <h1 className="text-[clamp(1.65rem,8vw,1.9rem)] leading-tight font-[650] tracking-[-0.04em] sm:text-[min(5vw,3rem)]">
          Review a pull request
        </h1>
        <p className="mt-3 text-base text-pretty text-muted sm:text-lg">
          Three specialists review your code.{" "}
          <span className="block md:inline">
            A lead reviewer checks their findings.
          </span>
        </p>
        <PullRequestInput />
        <ReviewTeam />
      </main>
    </>
  );
}
