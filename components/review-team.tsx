const reviewers = [
  {
    name: "Correctness",
    icon: (
      <path d="M12 2 21 5.5V11c0 5-4 9-9 11-5-2-9-6-9-11V5.5L12 2Zm-4 9.5 2.7 2.7 5.5-5.5" />
    ),
  },
  {
    name: "Architecture",
    icon: (
      <path d="m12 2 10 5-10 5L2 7l10-5Zm-10 10 10 5 10-5M2 17l10 5 10-5" />
    ),
  },
  {
    name: "Testing",
    icon: (
      <path d="M8 2h8m-7 0v7L3 19a2 2 0 0 0 1.75 3h14.5A2 2 0 0 0 21 19L15 9V2M6 14h12" />
    ),
  },
  {
    name: "Lead Reviewer",
    icon: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </>
    ),
  },
];

export default function ReviewTeam() {
  return (
    <ol aria-label="Review team" className="review-team">
      {reviewers.map(({ name, icon }) => (
        <li key={name}>
          <svg
            aria-hidden="true"
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-accent"
          >
            {icon}
          </svg>
          {name}
        </li>
      ))}
    </ol>
  );
}
