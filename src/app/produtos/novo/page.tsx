import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import ProdutoForm from "@/components/produtos/ProdutoForm";

export default function NovoProdutoPage() {
  return (
    <div className="animar-entrada mx-auto max-w-3xl">
      <PageHeader titulo="Novo produto" descricao="Peças e produtos que a WSS vende ou usa nas OS." />
      <Card>
        <ProdutoForm />
      </Card>
    </div>
  );
}
