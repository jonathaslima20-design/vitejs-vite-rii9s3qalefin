import React, { forwardRef } from 'react';
import { Input } from './input';
import { cn } from '@/lib/utils';

export interface PhoneInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
}

const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ className, value = '', onChange, ...props }, ref) => {
    
    const formatPhoneNumber = (input: string): string => {
      // Remove all non-numeric characters
      const numbers = input.replace(/\D/g, '');
      
      // Limit to 11 digits (Brazilian mobile format)
      const limitedNumbers = numbers.slice(0, 11);
      
      // Format based on length
      if (limitedNumbers.length <= 2) {
        return limitedNumbers;
      } else if (limitedNumbers.length <= 7) {
        return `(${limitedNumbers.slice(0, 2)}) ${limitedNumbers.slice(2)}`;
      } else {
        return `(${limitedNumbers.slice(0, 2)}) ${limitedNumbers.slice(2, 7)}-${limitedNumbers.slice(7)}`;
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const input = e.target.value;
      const formatted = formatPhoneNumber(input);
      
      // Extract only numbers for the onChange callback
      const numbersOnly = input.replace(/\D/g, '');
      
      // Update the input display
      e.target.value = formatted;
      
      // Call onChange with numbers only
      if (onChange) {
        onChange(numbersOnly);
      }
    };

    // Format the initial value
    const displayValue = formatPhoneNumber(value);

    return (
      <Input
        {...props}
        ref={ref}
        type="tel"
        value={displayValue}
        onChange={handleChange}
        placeholder="(11) 99999-9999"
        className={cn(className)}
        maxLength={15} // (XX) XXXXX-XXXX
      />
    );
  }
);

PhoneInput.displayName = 'PhoneInput';

export { PhoneInput };