import lapangF1 from '../assets/images/lapang/Lapang F1.webp'
import lapangF2 from '../assets/images/lapang/Lapang F2.webp'
import futsalF2 from '../assets/images/lapang/Lapang F2.webp'
import mejaBilliard from '../assets/images/lapang/Meja Billiard.webp'
import tenisMeja from '../assets/images/lapang/lapang-bola.webp'
import pickleball from '../assets/images/lapang/lapang-bola.webp'
import sepakBola from '../assets/images/lapang/lapang-bola.webp'

export interface SportStory {
  id: string
  title: string
  subtitle: string
  image: string
  category: string
}

export interface PricingTier {
  timeRange: string
  price: string
}

export interface CourtFacility {
  id: string
  name: string
  category: string
  courtName: string
  priceFormatted: string
  rawPrice: number
  unit: string
  image: string
  description: string
  includes: string[]
  operatingHours: string
  isEventCapable?: boolean
  pricingTiers?: PricingTier[]
}

export const SPORT_STORIES: SportStory[] = [
  {
    id: 'futsal',
    title: 'Futsal',
    subtitle: 'Lapang F1 & F2',
    image: lapangF1,
    category: 'futsal',
  },
  {
    id: 'badminton',
    title: 'Badminton',
    subtitle: 'Free Raket & Kok (F2)',
    image: lapangF2,
    category: 'badminton',
  },
  {
    id: 'biliard',
    title: 'Biliard',
    subtitle: '2 Meja Standar',
    image: mejaBilliard,
    category: 'biliard',
  },
  {
    id: 'tenis-meja',
    title: 'Tenis Meja',
    subtitle: 'Free Bet & Bola',
    image: tenisMeja,
    category: 'tenis-meja',
  },
  {
    id: 'basket',
    title: 'Basket',
    subtitle: 'Lapang F1',
    image: lapangF1,
    category: 'basket',
  },
  {
    id: 'pickleball',
    title: 'Pickleball',
    subtitle: 'Lapang F2',
    image: pickleball,
    category: 'pickleball',
  },
  {
    id: 'event-space',
    title: 'Event Hall',
    subtitle: 'Wedding & Gathering',
    image: lapangF2,
    category: 'event',
  },
]

export const COURT_FACILITIES: CourtFacility[] = [
  {
    id: 'futsal-f1',
    name: 'Futsal',
    courtName: 'Lapang F1 (Futsal & Basket)',
    category: 'futsal',
    priceFormatted: 'Rp 125.000',
    rawPrice: 125000,
    unit: '/ jam',
    image: lapangF1,
    description: 'Lapangan indoor 17m x 23m untuk futsal dan basket dengan pencahayaan LED optimal dan mini tribun.',
    includes: ['Rompi tanding', 'Bola futsal standar', 'Papan skor digital', 'Kamar bilas & toilet'],
    operatingHours: '07.00 – 24.00 WIB',
    isEventCapable: true,
    pricingTiers: [
      { timeRange: '07.00 – 15.00', price: 'Rp 125.000 / jam' },
      { timeRange: '15.00 – 18.00', price: 'Rp 150.000 / jam' },
      { timeRange: '18.00 – 24.00', price: 'Rp 175.000 / jam' },
    ],
  },
  {
    id: 'futsal-f2',
    name: 'Futsal',
    courtName: 'Lapang F2 (Futsal, Pickleball & Badminton)',
    category: 'futsal',
    priceFormatted: 'Rp 125.000',
    rawPrice: 125000,
    unit: '/ jam',
    image: futsalF2,
    description: 'Lapangan indoor 15m x 23m serbaguna untuk futsal, pickleball, dan badminton (1 olahraga di 1 waktu).',
    includes: ['Rompi pertandingan', 'Bola futsal', 'Air minum galon', 'Parkir luas'],
    operatingHours: '07.00 – 24.00 WIB',
    isEventCapable: true,
    pricingTiers: [
      { timeRange: '07.00 – 15.00', price: 'Rp 125.000 / jam' },
      { timeRange: '15.00 – 18.00', price: 'Rp 150.000 / jam' },
      { timeRange: '18.00 – 24.00', price: 'Rp 175.000 / jam' },
    ],
  },
  {
    id: 'badminton-f2',
    name: 'Badminton',
    courtName: 'Lapang F2',
    category: 'badminton',
    priceFormatted: 'Rp 65.000',
    rawPrice: 65000,
    unit: '/ jam',
    image: lapangF2,
    description: 'Lapangan bulutangkis di Lapang F2 dengan net presisi tinggi, gratis 2 raket dan 1 kok.',
    includes: ['2 Raket badminton gratis', '1 Kok tanding', 'Net badminton standar'],
    operatingHours: '07.00 – 24.00 WIB',
    pricingTiers: [
      { timeRange: '07.00 – 16.00', price: 'Rp 65.000 / jam' },
      { timeRange: '16.00 – 24.00', price: 'Rp 80.000 / jam' },
    ],
  },
  {
    id: 'basket-f1',
    name: 'Basket',
    courtName: 'Lapang F1',
    category: 'basket',
    priceFormatted: 'Rp 125.000',
    rawPrice: 125000,
    unit: '/ jam',
    image: lapangF1,
    description: 'Lapangan basket indoor di Lapang F1 (17m x 23m) dengan ring kokoh dan penerangan LED.',
    includes: ['Bola basket Molten', 'Papan skor', 'Kamar ganti'],
    operatingHours: '07.00 – 24.00 WIB',
    pricingTiers: [
      { timeRange: '07.00 – 15.00', price: 'Rp 125.000 / jam' },
      { timeRange: '15.00 – 18.00', price: 'Rp 150.000 / jam' },
      { timeRange: '18.00 – 24.00', price: 'Rp 175.000 / jam' },
    ],
  },
  {
    id: 'tenis-meja-1',
    name: 'Tenis Meja',
    courtName: 'Ruang Tenis Meja (Meja 1)',
    category: 'tenis-meja',
    priceFormatted: 'Rp 20.000',
    rawPrice: 20000,
    unit: '/ jam',
    image: tenisMeja,
    description: 'Meja tenis meja berkualitas tinggi dengan pantulan konsisten di ruangan nyaman.',
    includes: ['Gratis 2 Bet tenis meja', 'Bola pingpong', 'Ruang santai'],
    operatingHours: '07.00 – 23.00 WIB',
    pricingTiers: [
      { timeRange: 'Paket Normal', price: 'Rp 20.000 / jam' },
      { timeRange: 'Paket 2 Jam', price: 'Rp 30.000 / 2 jam' },
    ],
  },
  {
    id: 'tenis-meja-2',
    name: 'Tenis Meja',
    courtName: 'Ruang Tenis Meja (Meja 2)',
    category: 'tenis-meja',
    priceFormatted: 'Rp 20.000',
    rawPrice: 20000,
    unit: '/ jam',
    image: tenisMeja,
    description: 'Meja tenis meja meja 2 untuk latihan solo maupun sparring ganda seru bersama teman.',
    includes: ['Gratis 2 Bet tenis meja', 'Bola pingpong', 'Dispenser air'],
    operatingHours: '07.00 – 23.00 WIB',
    pricingTiers: [
      { timeRange: 'Paket Normal', price: 'Rp 20.000 / jam' },
      { timeRange: 'Paket 2 Jam', price: 'Rp 30.000 / 2 jam' },
    ],
  },
  {
    id: 'biliard-1',
    name: 'Biliard',
    courtName: 'Ruang Biliard (Meja 1)',
    category: 'biliard',
    priceFormatted: 'Rp 35.000',
    rawPrice: 35000,
    unit: '/ jam',
    image: mejaBilliard,
    description: 'Meja biliard 9-feet laken import halus, stick lurus berkualitas, dan pencahayaan studio fokus.',
    includes: ['Stick biliard pilihan', 'Chalk / kapur', 'Ruang nyaman & sound system'],
    operatingHours: '07.00 – 23.00 WIB',
    pricingTiers: [
      { timeRange: 'Paket Normal', price: 'Rp 35.000 / jam' },
      { timeRange: 'Paket Rame', price: 'Rp 50.000 / 2 jam' },
    ],
  },
  {
    id: 'biliard-2',
    name: 'Biliard',
    courtName: 'Ruang Biliard (Meja 2)',
    category: 'biliard',
    priceFormatted: 'Rp 35.000',
    rawPrice: 35000,
    unit: '/ jam',
    image: mejaBilliard,
    description: 'Meja biliard meja 2 dengan ambience eksklusif dan santai untuk nongkrong dan bermain.',
    includes: ['Stick biliard lengkap', 'Rest stick', 'Chalk', 'Area sofa tunggu'],
    operatingHours: '07.00 – 23.00 WIB',
    pricingTiers: [
      { timeRange: 'Paket Normal', price: 'Rp 35.000 / jam' },
      { timeRange: 'Paket Rame', price: 'Rp 50.000 / 2 jam' },
    ],
  },
  {
    id: 'pickleball-f2',
    name: 'Pickleball',
    courtName: 'Lapang F2',
    category: 'pickleball',
    priceFormatted: 'Rp 50.000',
    rawPrice: 50000,
    unit: '/ jam',
    image: pickleball,
    description: 'Cabang olahraga seru perpaduan tenis dan badminton di Lapang F2 yang mudah dimainkan semua usia.',
    includes: ['Net pickleball portable resmi', 'Penerangan malam hari', 'Kamar bilas'],
    operatingHours: '07.00 – 24.00 WIB',
    pricingTiers: [
      { timeRange: 'Weekday 07.00–18.00', price: 'Rp 50.000 / jam' },
      { timeRange: 'Weekday 18.00–24.00', price: 'Rp 75.000 / jam' },
      { timeRange: 'Weekend 07.00–18.00', price: 'Rp 75.000 / jam' },
      { timeRange: 'Weekend 18.00–24.00', price: 'Rp 50.000 / jam' },
    ],
  },
  {
    id: 'sepakbola-tugu',
    name: 'Sepak Bola',
    courtName: 'Lapang Sepak Bola (Tugu Laksana)',
    category: 'sepakbola',
    priceFormatted: 'Rp 250.000',
    rawPrice: 250000,
    unit: '/ 2 jam',
    image: sepakBola,
    description: 'Lapangan sepak bola di kawasan Tugu Laksana dengan tarif flat 2 jam untuk pertandingan komunitas.',
    includes: ['Paket langsung 2 jam', 'Gawang standar'],
    operatingHours: '07.00 – 17.00 WIB',
    pricingTiers: [
      { timeRange: '07.00 – 17.00', price: 'Rp 250.000 / 2 jam' },
    ],
  },
  {
    id: 'event-hall',
    name: 'Event Space',
    courtName: 'Lapang F1 & F2 Multifungsi',
    category: 'event',
    priceFormatted: 'Nego Event',
    rawPrice: 0,
    unit: 'sesuai durasi',
    image: lapangF2,
    description: 'Sewa aula serbaguna Lapang F1 & F2 untuk wedding, gathering komunitas, pentas musik, atau pameran.',
    includes: ['Kapasitas hingga 500+ orang', 'Kelistrikan daya besar', 'Akses parkir luas', 'Kunci slot otomatis'],
    operatingHours: 'Fleksibel sesuai kesepakatan',
    isEventCapable: true,
    pricingTiers: [
      { timeRange: 'Tarif Dasar + Tambahan', price: 'Nego manual per acara' },
    ],
  },
]

