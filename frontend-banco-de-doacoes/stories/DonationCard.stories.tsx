import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { DonationCard } from "@/components/home/donation-card";
import { doacoesExemplo } from "@/stories/fixtures/doacoes";

const meta = {
  title: "Doações/Cartão de doação",
  component: DonationCard,
  tags: ["autodocs"],
  args: { item: doacoesExemplo[0], href: "/busca?anuncio=1" },
  decorators: [(Story) => <div className="max-w-sm"><Story /></div>],
} satisfies Meta<typeof DonationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};
export const Selecionado: Story = { args: { item: doacoesExemplo[0], selecionado: true } };
export const FotoIndisponivel: Story = { args: { item: { ...doacoesExemplo[0], titulo: "Livro sem foto" } } };
export const ComStatus: Story = { args: { item: doacoesExemplo[0], status: "RESERVADO", rodape: "2 interessados" } };
