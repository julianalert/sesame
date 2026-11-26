import {
  CalendarCheck,
  CalendarHeart,
  Car,
  ConciergeBell,
  CookingPot,
  Dices,
  Footprints,
  HandHeart,
  Landmark,
  Laptop,
  MessagesSquare,
  Moon,
  Shirt,
  ShoppingBasket,
  Soup,
  Sparkles,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import type { OfferSlug } from "@/content/offers";
import type { ServiceSlug } from "@/content/services";

export const serviceIcons: Record<ServiceSlug, LucideIcon> = {
  "conversation-lecture": MessagesSquare,
  "promenades-sorties": Footprints,
  "aide-informatique-administrative": Laptop,
  "jeux-de-societe": Dices,
  "sorties-culturelles": Landmark,
  "accompagnement-rendez-vous": CalendarCheck,
  "aide-aux-courses": ShoppingBasket,
  "preparation-repas": CookingPot,
  "garde-de-nuit": Moon,
  "aide-menagere-repassage": Shirt,
  "nettoyage-vitres": Sparkles,
  jardinage: Sprout,
  "portage-repas": Soup,
  "transport-accompagne": Car,
  "repit-aidants": HandHeart,
};

export const offerIcons: Record<OfferSlug, LucideIcon> = {
  "compagnie-ponctuelle": CalendarCheck,
  "compagnie-hebdomadaire": CalendarHeart,
  "aide-a-domicile": ConciergeBell,
};
