import logo from '../assets/logo.png'
import { Link } from 'react-router-dom'

function BrandLogo() {
  return (
    <Link to="/dashboard" aria-label="Go to dashboard" className="flex shrink-0 items-center gap-2">
      <img src={logo} alt="BizPilot" className="brand-logo-image h-11 w-auto shrink-0 sm:h-[72px]" />
    </Link>
  )
}

export default BrandLogo