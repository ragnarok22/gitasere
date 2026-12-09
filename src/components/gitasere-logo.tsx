import Image from 'next/image';

export function GitAsereLogo() {
  return (
    <span className="inline-flex items-center gap-3 align-middle font-slab text-2xl leading-none">
      <Image src="/gitasere-favicon.svg" alt="" width={36} height={36} loading="eager" />
      GitAsere
    </span>
  );
}
