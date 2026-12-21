import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import GetStartedSection from "@/components/homepage/get-started";
import HeroSection from "@/components/homepage/hero";
import InControlSection from "@/components/homepage/in-control";
import LandingFooter from "@/components/homepage/landing-footer";
import HomeNavbar from "@/components/homepage/navbar";
import StepsSection from "@/components/homepage/steps";
import StickyTryBar from "@/components/homepage/sticky-try-bar";
import TryOliveSection from "@/components/homepage/try-olive";
import FilmPlayer from "@/components/homepage/film/film-player";
import { FILM_PATH } from "@/components/homepage/film/film";

// Set when the film is opened from this page, so closing it steps back in history (and the
// phone's back button closes it). A shared /film link opened cold has nothing to step back to.
let openedFromHome = false;

// The landing page. "/" shows it; "/film" shows it with the film playing on top, which is
// the address people share.
export default function HomePage({ filmOpen = false }: { filmOpen?: boolean }) {
    const navigate = useNavigate();

    // The phone's back button closes the film without going through closeFilm.
    useEffect(() => {
        if (!filmOpen) openedFromHome = false;
    }, [filmOpen]);

    const openFilm = () => {
        openedFromHome = true;
        void navigate({ to: FILM_PATH });
    };

    const closeFilm = () => {
        if (openedFromHome) {
            openedFromHome = false;
            window.history.back();
        } else {
            void navigate({ to: "/", replace: true });
        }
    };

    return (
        <>
            <HomeNavbar />
            <HeroSection onPlayFilm={openFilm} />
            <StepsSection />
            <TryOliveSection />
            <InControlSection />
            <GetStartedSection />
            <LandingFooter />
            <StickyTryBar />
            <FilmPlayer open={filmOpen} onClose={closeFilm} />
        </>
    );
}
