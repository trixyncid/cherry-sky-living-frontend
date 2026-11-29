/**
 * Home page (redesign/26): layout and components after the Behance
 * "Inhouse" real-estate main page, filled with our brand, copy and
 * dashboard data. Testimonials and video wait for real content.
 */

"use client";

import { useState } from "react";
import { SiteShell } from "@/components/site/SiteShell";
import { residencePhoto } from "@/components/site/site-data";
import { useKosts } from "@/lib/hooks/use-kost-data";
import {
  HomeFormat,
  HomePlaces,
  HomeRoomPills,
  HomeSteps,
  HomeWhy,
} from "./HomeBody";
import { HomeHero, HomeOffers, type OfferFilter } from "./HomeTop";

const NO_FILTER: OfferFilter = { residence: "", budget: 0 };

export function HomePage() {
  const { data: kosts } = useKosts();
  const [filter, setFilter] = useState<OfferFilter>(NO_FILTER);
  const photos = kosts.map(residencePhoto).filter(Boolean) as string[];

  return (
    <SiteShell>
      <HomeHero kosts={kosts} photo={photos[0]} onFilter={setFilter} />
      <HomeOffers
        kosts={kosts}
        filter={filter}
        onClear={() => setFilter(NO_FILTER)}
      />
      <HomeFormat kosts={kosts} photo={photos[1] ?? photos[0]} />
      <HomeRoomPills kosts={kosts} />
      <HomeWhy kosts={kosts} />
      <HomePlaces kosts={kosts} />
      <HomeSteps />
    </SiteShell>
  );
}
