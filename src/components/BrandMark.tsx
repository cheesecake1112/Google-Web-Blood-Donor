interface BrandMarkProps {
  className?: string;
}

/**
 * Circular "Drop b" monogram (Option 1) rendered strictly in
 * Brown Red (#AD2831) and Pearl Beige (#F3E6BD).
 */
export default function BrandMark({ className }: BrandMarkProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="48" fill="#AD2831" />
      <path
        d="M28 21A2 2 0 0 1 30 19H39A2 2 0 0 1 41 21V37.9A22 22 0 1 1 28 58Z"
        fill="#F3E6BD"
      />
      <path
        d="M50 42C50 42 60 53.5 60 59A10 10 0 0 1 40 59C40 53.5 50 42 50 42Z"
        fill="#AD2831"
      />
    </svg>
  );
}
