/** Lo que acepta el alumno. La ley pide que consienta empezar ya y que sepa que pierde el derecho. */
const REFUND_WAIVER =
  "Quiero empezar ya la primera clase, sin esperar a que pasen los 14 días, y sé que al hacerlo pierdo mi derecho de desistimiento y el reembolso.";

export const waiverText = (cancelsWithdrawal: boolean) =>
  cancelsWithdrawal ? `${REFUND_WAIVER} También retiro la devolución que había pedido.` : REFUND_WAIVER;

/** Las dos etiquetas que fija la norma del botón de desistimiento */
export const WITHDRAW_LABEL = "Desistir del contrato aquí";
export const WITHDRAW_CONFIRM_LABEL = "Confirmar desistimiento";
