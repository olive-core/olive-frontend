import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect } from "react";
import HomePage from "@/components/homepage/home-page";
import { useAuthStore } from "@/stores/auth-store";


export const Route = createFileRoute('/')({
    component: Landing,
})

function Landing() {

    const { isLoggedIn, activeView } = useAuthStore();
    const navigate = useNavigate({ from: '/' })

    useEffect(() => {
        if (isLoggedIn) {
            navigate({ to: activeView === 'patient' ? '/patient' : activeView === 'attendant' ? '/attendant' : '/doctor' });
        }
    }, [isLoggedIn, activeView, navigate]);

    return <HomePage />
}
