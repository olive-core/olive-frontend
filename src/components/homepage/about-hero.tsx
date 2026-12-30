import { TextAnimate } from "../ui/text-animate";

export default function AboutHero() {
    return (
        <section className="bg-radial from-primary/13 to-transparent">
            <div className="flex items-center justify-center container mx-auto">
                <div className="flex flex-col items-center max-w-3xl text-center pt-24 pb-8 sm:pt-28 sm:pb-10">

                    <TextAnimate
                        animation="blurInUp"
                        by="line"
                        once
                        className="font-display text-4xl sm:text-5xl md:text-6xl leading-tight font-light"
                        as="h2"
                    >
                        Inventing Tomorrow
                    </TextAnimate>

                    <p className="text-base sm:text-lg mt-5 opacity-80">
                        Olive is an AI healthcare platform for doctors and patients. It turns the consultation into a prescription and clinical notes for the doctor to review, and keeps every prescription on the patient's phone. Now live in Bangladesh.
                    </p>
                </div>
            </div>
        </section>
    );
}
