import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

// same paths as LogoMark
const MARK =
  '<path fill="#182873" d="M157 23Q162 19.5 167 23Q205 49 254 65.5Q259 67 255 70L241 82Q237 86 232 84Q197 71 164 50.5Q161 49 158 50.5Q116 80 60 93Q53 94.5 53 101C51 165 66 229 111 271V305.5C56 260 24 185 29 86Q29 76 39 74.5C80 67 118 49 157 23ZM118.5 288.5C134 269 152 268 164 297C186 276 218 247 256 223.5C222 264 191 301 162 339C151 316 143 284 118.5 288.5Z"/>' +
  '<path fill="#c00000" fill-rule="evenodd" d="M100 154C100 115 121 90 157 90C191 90 208 114 208 146V149Q208 159 198 159H122C122 187 135 202 162 202C181 202 190 196 198 193Q203 191.5 203.5 197C204 205 202 209 195 212C185 216 174 218.5 160 218.5C122 218.5 100 196 100 154ZM123 143H187C188 121 176 107 156 107C136 107 124 123 123 143Z"/>';

// span is the canvas in mark units; the mark is 319 tall, centred at 142.5, 179.5
function tile(span: number, radius: number) {
  const x = 142.5 - span / 2;
  const y = 179.5 - span / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${span} ${span}"><rect x="${x}" y="${y}" width="${span}" height="${span}" rx="${span * radius}" fill="#fff"/>${MARK}</svg>`;
}
const png = (size: number, svg: string, out: string) =>
  sharp(Buffer.from(svg.replace('<svg ', `<svg width="${size}" height="${size}" `))).png().toFile(out);

writeFileSync('public/icons/logo.svg', tile(380, 0.22));
await png(192, tile(440, 0.22), 'public/icons/icon-192.png');
await png(512, tile(440, 0.22), 'public/icons/icon-512.png');
// maskable: mark inside the safe zone, full bleed
await png(512, tile(460, 0), 'public/icons/maskable-512.png');
// iOS rounds the corners itself
await png(180, tile(440, 0), 'public/apple-touch-icon.png');
