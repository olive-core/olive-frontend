import { Link } from "@tanstack/react-router";
import OliveLogo from "./olive-logo";

// The logo always leads to the landing page, signed in or not. Signed-in people reach their
// workspace again through "Register or sign in" there.
export default function NavbarLogo() {
    return (
        <Link to="/" className="flex shrink-0 items-center" aria-label="Olive home">
            <OliveLogo />
        </Link>
    )
}
