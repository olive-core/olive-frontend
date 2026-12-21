import { createFileRoute } from '@tanstack/react-router'
import HomePage from "@/components/homepage/home-page";

// The shareable address of the launch film: the landing page with the film open on top.
// Signed-in doctors stay here too, since someone sent them this link to watch it.
export const Route = createFileRoute('/film')({
    component: () => <HomePage filmOpen />,
})
