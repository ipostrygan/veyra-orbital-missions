import { steps } from "./utils/steps";

/**
 * The page as it prerenders, before the flow reads the URL: the rail and
 * blocks the shape of the first step, so nothing jumps when it arrives.
 */
export function ReserveSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-12 lg:grid-cols-12 lg:gap-x-10">
      <span role="status" className="sr-only">
        Opening your reservation
      </span>
      <div aria-hidden className="flex flex-col gap-10 lg:col-span-3">
        <span className="label-mono text-fg-muted">Reserve your seat</span>
        <ol className="hidden flex-col gap-9 border-l border-hairline pl-8 lg:flex">
          {steps.map((step) => (
            <li key={step.id} className="flex flex-col gap-2 text-fg-subtle">
              <span className="skeleton h-2.5 w-10" />
              <span className="font-serif text-[clamp(2.5rem,3.6vw,4.25rem)] leading-[0.95] italic opacity-40">
                {step.title}
              </span>
            </li>
          ))}
        </ol>
        <span className="skeleton h-14 w-40 lg:hidden" />
      </div>
      <div aria-hidden className="flex flex-col gap-10 lg:col-span-6 xl:col-span-5">
        <div className="flex flex-col gap-4">
          <span className="skeleton h-2.5 w-24" />
          <span className="skeleton h-[clamp(2rem,4.5vw,4.5rem)] w-4/5" />
        </div>
        <div className="flex flex-col border-t border-hairline">
          {Array.from({ length: 5 }, (_, index) => (
            <span key={index} className="flex items-center gap-6 border-b border-hairline py-6">
              <span className="skeleton h-5 w-36" />
              <span className="skeleton ml-auto h-2.5 w-24" />
            </span>
          ))}
        </div>
      </div>
      <div aria-hidden className="hidden lg:col-span-3 lg:block xl:col-start-10">
        <span className="skeleton h-96 w-full rounded-md" />
      </div>
    </div>
  );
}
