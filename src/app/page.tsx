import Scout from "@/components/Scout";
import { About, Cards, Data, Footer, Hero, How, Modes, Section, SiteNav } from "@/components/Site";

export default function Page() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <Section id="scout" kicker="Try it now" title="The Scout" lede="Pick a chain, tap a character, and find out what you are looking at."><Scout /></Section>
        <How />
        <Modes />
        <Cards />
        <Data />
        <About />
      </main>
      <Footer />
    </>
  );
}
