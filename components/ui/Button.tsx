'use client';

import { motion, type HTMLMotionProps } from 'framer-motion';
import { springHover } from '@/lib/motion';
import { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles';

export { buttonClasses, type ButtonSize, type ButtonVariant } from './buttonStyles';

interface ButtonProps extends HTMLMotionProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/** Button with spring press and hover feedback. Disabled buttons stay still. */
export function Button({ variant = 'secondary', size = 'md', className, type = 'button', disabled, ...props }: ButtonProps) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      className={buttonClasses(variant, size, className, { motion: true })}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.97, y: 0 }}
      transition={springHover}
      {...props}
    />
  );
}
