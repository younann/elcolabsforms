import { cx } from './cx';

export const APP_NAME = 'ELCO';
export const TAGLINE = 'מעבדה לבדיקות גילוי וכיבוי אש';

/** ELCO shield with check and red "e". */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="-27.5 9.5 340 340" className={className} aria-hidden>
      <path className="fill-brand" d="M157 23Q162 19.5 167 23Q205 49 254 65.5Q259 67 255 70L241 82Q237 86 232 84Q197 71 164 50.5Q161 49 158 50.5Q116 80 60 93Q53 94.5 53 101C51 165 66 229 111 271V305.5C56 260 24 185 29 86Q29 76 39 74.5C80 67 118 49 157 23ZM118.5 288.5C134 269 152 268 164 297C186 276 218 247 256 223.5C222 264 191 301 162 339C151 316 143 284 118.5 288.5Z" />
      <path className="fill-brand-red" fillRule="evenodd" d="M100 154C100 115 121 90 157 90C191 90 208 114 208 146V149Q208 159 198 159H122C122 187 135 202 162 202C181 202 190 196 198 193Q203 191.5 203.5 197C204 205 202 209 195 212C185 216 174 218.5 160 218.5C122 218.5 100 196 100 154ZM123 143H187C188 121 176 107 156 107C136 107 124 123 123 143Z" />
    </svg>
  );
}

export type BrandProps = { size?: 'md' | 'lg'; compact?: boolean; className?: string };

export function Brand({ size = 'md', compact, className }: BrandProps) {
  const lg = size === 'lg';
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <LogoMark className={lg ? 'size-12' : 'size-8'} />
      <span className={cx('font-bold tracking-[0.08em] text-brand', lg ? 'text-[26px]' : 'text-[19px]', compact && 'max-sm:sr-only')} dir="ltr">
        {APP_NAME}
      </span>
    </span>
  );
}

export function DevCredit({ className }: { className?: string }) {
  return (
    <p className={cx('text-center text-xs text-muted', className)} dir="ltr">
      Developed by{' '}
      <a href="https://devultra.net" target="_blank" rel="noopener noreferrer" className="font-medium underline-offset-2 hover:underline">
        devultra.net
      </a>
    </p>
  );
}
