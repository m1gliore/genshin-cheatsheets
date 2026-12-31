import { useState } from 'react';
import type { LucideIcon } from 'lucide-react';

// Добавили строгие типы для пропсов иконки
interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  className?: string;
}

interface SafeImageProps {
  src: string;
  alt: string;
  Icon: LucideIcon;
  iconProps?: IconProps;
  imgClass?: string;
  fallbackClass?: string;
}

export default function SafeImage({
  src,
  alt,
  Icon,
  iconProps,
  imgClass,
  fallbackClass,
}: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasError = failedSrc === src;

  if (!src || hasError) {
    return fallbackClass ? (
      <div className={fallbackClass}>
        <Icon {...iconProps} />
      </div>
    ) : (
      <Icon {...iconProps} />
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className={imgClass}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(src)}
    />
  );
}
