import {
  Apple, Armchair, Baby, Backpack, Bed, Bike, Blocks, BookOpen, Brush, Camera, Car, CookingPot, Dog, Flower2,
  Footprints, Gamepad2, Gift, GraduationCap, Hammer, HeartPulse, Home, Lamp, Laptop, Leaf, Monitor, Music, Package,
  Palette, Pill, Refrigerator, Shirt, ShoppingBag, Smartphone, Sparkles, Tent, ToyBrick, Trophy, Utensils, Watch,
  Wrench, type LucideIcon,
} from "lucide-react";
import { createElement } from "react";
import { cn } from "@/lib/utils";

// Galeria fechada: o administrador escolhe uma destas chaves e o banco guarda só a chave.
// A migração do back-end usa a mesma lista; ao incluir um ícone, inclua nos dois lados.
export const ICONES_CATEGORIA: Record<string, { icone: LucideIcon; rotulo: string }> = {
  package: { icone: Package, rotulo: "Caixa" },
  shirt: { icone: Shirt, rotulo: "Roupa" },
  footprints: { icone: Footprints, rotulo: "Calçado" },
  "shopping-bag": { icone: ShoppingBag, rotulo: "Sacola" },
  watch: { icone: Watch, rotulo: "Acessório" },
  backpack: { icone: Backpack, rotulo: "Mochila" },
  apple: { icone: Apple, rotulo: "Alimento" },
  utensils: { icone: Utensils, rotulo: "Talheres" },
  "cooking-pot": { icone: CookingPot, rotulo: "Panela" },
  refrigerator: { icone: Refrigerator, rotulo: "Eletrodoméstico" },
  armchair: { icone: Armchair, rotulo: "Móvel" },
  bed: { icone: Bed, rotulo: "Cama" },
  lamp: { icone: Lamp, rotulo: "Luminária" },
  home: { icone: Home, rotulo: "Casa" },
  monitor: { icone: Monitor, rotulo: "Eletrônico" },
  laptop: { icone: Laptop, rotulo: "Notebook" },
  smartphone: { icone: Smartphone, rotulo: "Celular" },
  camera: { icone: Camera, rotulo: "Câmera" },
  "gamepad-2": { icone: Gamepad2, rotulo: "Jogos" },
  "book-open": { icone: BookOpen, rotulo: "Livro" },
  "graduation-cap": { icone: GraduationCap, rotulo: "Educação" },
  palette: { icone: Palette, rotulo: "Arte" },
  brush: { icone: Brush, rotulo: "Pincel" },
  music: { icone: Music, rotulo: "Música" },
  "toy-brick": { icone: ToyBrick, rotulo: "Brinquedo" },
  blocks: { icone: Blocks, rotulo: "Blocos" },
  baby: { icone: Baby, rotulo: "Bebê" },
  sparkles: { icone: Sparkles, rotulo: "Higiene e beleza" },
  pill: { icone: Pill, rotulo: "Farmácia" },
  "heart-pulse": { icone: HeartPulse, rotulo: "Saúde" },
  dog: { icone: Dog, rotulo: "Animais" },
  leaf: { icone: Leaf, rotulo: "Plantas" },
  "flower-2": { icone: Flower2, rotulo: "Jardim" },
  bike: { icone: Bike, rotulo: "Bicicleta" },
  car: { icone: Car, rotulo: "Veículo" },
  trophy: { icone: Trophy, rotulo: "Esporte" },
  tent: { icone: Tent, rotulo: "Camping" },
  wrench: { icone: Wrench, rotulo: "Ferramenta" },
  hammer: { icone: Hammer, rotulo: "Construção" },
  gift: { icone: Gift, rotulo: "Presente" },
};

export const ICONE_PADRAO = "package";

export function iconeCategoria(chave?: string | null): LucideIcon {
  return ICONES_CATEGORIA[chave ?? ""]?.icone ?? Package;
}

export function IconeCategoria({ icone, className }: { icone?: string | null; className?: string }) {
  // createElement: o ícone vem de uma galeria estática, não é um componente criado a cada render.
  return createElement(iconeCategoria(icone), { "aria-hidden": true, className: cn("size-4 shrink-0", className) });
}
