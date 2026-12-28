import { Star } from 'lucide-react';

interface RarityStarsProps {
  rarity: 4 | 5;
}

export default function RarityStars({ rarity }: RarityStarsProps) {
  // Выбираем цвет в зависимости от редкости
  const starColor =
    rarity === 5 ? 'text-amber-400 fill-amber-400' : 'text-purple-500 fill-purple-500';
  const dropShadow =
    rarity === 5
      ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]'
      : 'drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]';

  return (
    <div className={`flex items-center justify-center gap-1 ${dropShadow} mt-3`}>
      {/* Создаем массив нужной длины и рендерим звездочки */}
      {[...Array(rarity)].map((_, index) => (
        <Star key={index} size={20} className={starColor} />
      ))}
    </div>
  );
}
