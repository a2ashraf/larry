import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Demo from "@/components/Demo";
import Features from "@/components/Features";
import Comparison from "@/components/Comparison";
import HowItWorks from "@/components/HowItWorks";
import UseCases from "@/components/UseCases";
import Compliance from "@/components/Compliance";
import TrustedBy from "@/components/TrustedBy";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";

export default function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <Demo />
      <Features />
      <Comparison />
      <HowItWorks />
      <UseCases />
      <Compliance />
      <TrustedBy />
      <Contact />
      <Footer />
      <WhatsAppFloat />
    </>
  );
}
