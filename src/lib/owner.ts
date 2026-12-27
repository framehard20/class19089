/** Solo el dueño de la web, por el identificador de su cuenta. Sin `OWNER_USER_ID` no entra nadie. */
export const isOwner = (userId: string, ownerId = process.env.OWNER_USER_ID) => Boolean(ownerId) && userId === ownerId;
