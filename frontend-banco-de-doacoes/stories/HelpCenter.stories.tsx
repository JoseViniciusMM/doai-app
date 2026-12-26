import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HelpCenter } from "@/components/help/help-center";

const meta = {
  title: "Páginas/Central de Ajuda",
  component: HelpCenter,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  args: { acessoRelato: "ok" },
} satisfies Meta<typeof HelpCenter>;

export default meta;
type Story = StoryObj<typeof meta>;

export const PerguntasFechadas: Story = {};
export const Celular: Story = { globals: { viewport: { value: "mobile", isRotated: false } } };
export const Visitante: Story = { args: { acessoRelato: "login" } };
