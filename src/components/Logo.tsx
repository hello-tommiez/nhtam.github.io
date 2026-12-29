import monogramBrand from '../assets/brand/monogram-brand.svg'
import monogramMono from '../assets/brand/monogram-mono.svg'
import wordmark from '../assets/brand/wordmark-studio.svg'

/** TM Studio lockup. Its height comes from `--logo-height`. */
export function Logo({ color }: { color: 'mono' | 'brand' }) {
  return (
    <span className="logo" role="img" aria-label="TM Studio">
      <img src={color === 'mono' ? monogramMono : monogramBrand} alt="" />
      <img src={wordmark} alt="" />
    </span>
  )
}
