import Image from 'next/image';
import Link from 'next/link';

export default function ReeMockLogo({
  href = '/',
  size = 'md',
  showText = true,
}) {
  const imgClass =
    size === 'sm' ? 'h-7 w-auto object-contain' : 'h-8 w-auto object-contain';
  const textClass =
    size === 'sm'
      ? 'text-lg font-extrabold tracking-tight text-[#101827]'
      : 'text-xl font-extrabold tracking-tight text-[#101827]';

  const content = (
    <span className="inline-flex items-center gap-2">
      <Image
        src="/images/reemock-logo.png"
        alt="ReeMock"
        width={64}
        height={57}
        className={imgClass}
        priority={size !== 'sm'}
      />
      {showText && <span className={textClass}>ReeMock</span>}
    </span>
  );

  if (!href) return content;

  return (
    <Link href={href} className="inline-flex items-center">
      {content}
    </Link>
  );
}
