
import type { ReactNode } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  type TextInputProps,
  type PressableProps
} from "react-native";

type ButtonProps = PressableProps & {
  children: ReactNode;
  variant?: "primary" | "secondary" | "outline";
};

export function Button({
  children,
  variant = "primary",
  ...props
}: ButtonProps) {
  const styles = {
    primary: "bg-sumi",
    secondary: "bg-stone",
    outline: "border border-sumi bg-transparent"
  };

  const textStyles = {
    primary: "text-washi",
    secondary: "text-sumi",
    outline: "text-sumi"
  };

  return (
    <Pressable
      accessibilityRole="button"
      className={`min-h-11 px-6 py-3 items-center justify-center ${styles[variant]}`}
      {...props}
    >
      <Text className={`font-body text-sm font-medium ${textStyles[variant]}`}>
        {children}
      </Text>
    </Pressable>
  );
}

type InputProps = TextInputProps & {
  label: string;
  error?: string;
};

export function Input({
  label,
  error,
  ...props
}: InputProps) {
  return (
    <View className="gap-2">
      <Text className="text-sumi text-sm font-medium">
        {label}
      </Text>

      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#77736D"
        className="min-h-11 border border-border px-4 py-3 text-sumi"
        {...props}
      />

      {error ? (
        <Text className="text-shu text-xs">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

type BadgeProps = {
  children: ReactNode;
  variant?: "default" | "new" | "limited";
};

export function Badge({
  children,
  variant = "default"
}: BadgeProps) {
  const styles = {
    default: "bg-stone",
    new: "bg-indigo",
    limited: "bg-shu"
  };

  const textStyles = {
    default: "text-sumi",
    new: "text-white",
    limited: "text-white"
  };

  return (
    <View className={`px-3 py-1 self-start ${styles[variant]}`}>
      <Text className={`text-[10px] uppercase ${textStyles[variant]}`}>
        {children}
      </Text>
    </View>
  );
}

export function Hanko() {
  return (
    <View className="flex-row items-center gap-2">
      <View className="w-10 h-10 border-2 border-shu items-center justify-center">
        <Text className="text-shu text-xl font-japanese">
          選
        </Text>
      </View>

      <Text className="text-[10px] uppercase tracking-widest text-sumi">
        Elegido por el fundador
      </Text>
    </View>
  );
}

type CardProps = {
  children: ReactNode;
  className?: string;
};

export function Card({
  children,
  className = ""
}: CardProps) {
  return (
    <View className={`bg-white border border-border overflow-hidden ${className}`}>
      {children}
    </View>
  );
}
