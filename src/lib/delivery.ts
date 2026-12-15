export type Address = {
  address: string; city: string; cep: string;
  street?: string; neighborhood?: string; number?: string; complement?: string;
  recipientName?: string; recipientCpf?: string;
};

export type CustomerProfile = {
  firstName: string; lastName: string; phone: string; cpf?: string;
  defaultAddress?: Address; secondaryAddress?: Address;
};

export function recipientFor(profile: CustomerProfile, address?: Address) {
  // Endereços antigos usavam os dados do titular. Um destinatário próprio pode ficar sem CPF.
  if (address?.recipientName) return { name: address.recipientName, cpf: address.recipientCpf ?? '' };
  return { name: `${profile.firstName} ${profile.lastName}`.trim(), cpf: profile.cpf ?? '' };
}
