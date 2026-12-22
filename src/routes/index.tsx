import { createFileRoute, useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from "react";
import HomePage from "@/components/homepage/home-page";
import { useAuthStore } from "@/stores/auth-store";


export const Route = createFileRoute('/')({
    component: Landing,
})

function Landing() {

    const { isLoggedIn, activeView } = useAuthStore();
    const navigate = useNavigate({ from: '/' })
    // Opening Olive on this page (typed address, bookmark, the installed app) takes a signed-in
    // person to their workspace. Reaching it from inside Olive, as with the logo, shows the landing page.
    const isFirstPageOfVisit = useLocation({ select: (location) => location.state.__TSR_index === 0 });

    useEffect(() => {
        if (isLoggedIn && isFirstPageOfVisit) {
            navigate({ to: activeView === 'patient' ? '/patient' : activeView === 'attendant' ? '/attendant' : '/doctor', replace: true });
        }
    }, [isLoggedIn, isFirstPageOfVisit, activeView, navigate]);

    return <HomePage />
}
