export interface Sponsor {
  name: string;
  description: string;
  href: string;
  logo: string;
  luma: string;
}

export const SPONSORS: Sponsor[] = [
  {
    name: 'HackTandil',
    description: 'Un espacio comunitario para conocer personas que hacen tecnología en Tandil',
    href: 'https://hacktandil.org',
    logo: '/sponsors/hacktandil.svg',
    luma: 'https://luma.com/hacktandil',
  },
  {
    name: 'Nodo Serrano',
    description:
      'Comunidad Web3 en Tandil<br>Charlas y experiencias para entender y construir el futuro descentralizado',
    href: 'https://nodoserrano.org',
    logo: '/sponsors/nodoserrano.png',
    luma: 'https://luma.com/nodoserrano',
  },
];
