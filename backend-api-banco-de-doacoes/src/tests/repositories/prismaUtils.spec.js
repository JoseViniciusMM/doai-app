import { asLegacyDocument } from "../../repositories/prisma/prismaUtils.js";

describe("asLegacyDocument", () => {
    it("mantém fotos que são só URLs (relato de problema)", () => {
        const doc = asLegacyDocument({ id: "r1", fotos: ["/uploads/reportes/a.png"] });
        expect(doc._id).toBe("r1");
        expect(doc.fotos).toEqual(["/uploads/reportes/a.png"]);
    });

    it("continua convertendo fotos que são registros (item de doação)", () => {
        const doc = asLegacyDocument({ id: "i1", fotos: [{ id: "f1", url: "/uploads/itens/a.png" }] });
        expect(doc.fotos[0]._id).toBe("f1");
        expect(doc.fotos[0].url).toBe("/uploads/itens/a.png");
    });
});
