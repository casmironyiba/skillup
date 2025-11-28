"use client"

import * as React from "react"
import * as LabelPrimitive from "@radix-ui/react-label"
import { Slot } from "@radix-ui/react-slot"
import {
  Controller,
  ControllerProps,
  FieldPath,
  FieldValues,
  FormProvider,
  useFormContext,
} from "react-hook-form"
import { AlertCircle, Plus, Trash2 } from 'lucide-react';

import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import clsx from 'clsx';
import { useState, useRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';


interface SigninErrorProps {
  error: string | null;
  className?: string;
}

interface PasswordInputProps {
  password: string;
  setPassword: (val: string) => void;
  setError?: (val: string) => void;
  placeholder?: string;
}

const Form = FormProvider

type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
> = {
  name: TName
}

const FormFieldContext = React.createContext<FormFieldContextValue>(
  {} as FormFieldContextValue
)

const FormField = <
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
>({
  ...props
}: ControllerProps<TFieldValues, TName>) => {
  return (
    <FormFieldContext.Provider value={{ name: props.name }}>
      <Controller {...props} />
    </FormFieldContext.Provider>
  )
}

const useFormField = () => {
  const fieldContext = React.useContext(FormFieldContext)
  const itemContext = React.useContext(FormItemContext)
  const { getFieldState, formState } = useFormContext()

  const fieldState = getFieldState(fieldContext.name, formState)

  if (!fieldContext) {
    throw new Error("useFormField should be used within <FormField>")
  }

  const { id } = itemContext

  return {
    id,
    name: fieldContext.name,
    formItemId: `${id}-form-item`,
    formDescriptionId: `${id}-form-item-description`,
    formMessageId: `${id}-form-item-message`,
    ...fieldState,
  }
}

type FormItemContextValue = {
  id: string
}

const FormItemContext = React.createContext<FormItemContextValue>(
  {} as FormItemContextValue
)

const FormItem = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => {
  const id = React.useId()

  return (
    <FormItemContext.Provider value={{ id }}>
      <div ref={ref} className={cn("space-y-2", className)} {...props} />
    </FormItemContext.Provider>
  )
})
FormItem.displayName = "FormItem"

const FormLabel = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => {
  const { error, formItemId } = useFormField()

  return (
    <Label
      ref={ref}
      className={cn(error && "text-destructive", className)}
      htmlFor={formItemId}
      {...props}
    />
  )
})
FormLabel.displayName = "FormLabel"

const FormControl = React.forwardRef<
  React.ElementRef<typeof Slot>,
  React.ComponentPropsWithoutRef<typeof Slot>
>(({ ...props }, ref) => {
  const { error, formItemId, formDescriptionId, formMessageId } = useFormField()

  return (
    <Slot
      ref={ref}
      id={formItemId}
      aria-describedby={
        !error
          ? `${formDescriptionId}`
          : `${formDescriptionId} ${formMessageId}`
      }
      aria-invalid={!!error}
      {...props}
    />
  )
})
FormControl.displayName = "FormControl"

const FormDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => {
  const { formDescriptionId } = useFormField()

  return (
    <p
      ref={ref}
      id={formDescriptionId}
      className={cn("text-[0.8rem] text-muted-foreground", className)}
      {...props}
    />
  )
})
FormDescription.displayName = "FormDescription"

const FormMessage = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, children, ...props }, ref) => {
  const { error, formMessageId } = useFormField()
  const body = error ? String(error?.message) : children

  if (!body) {
    return null
  }

  return (
    <p
      ref={ref}
      id={formMessageId}
      className={cn("text-[0.8rem] font-medium text-destructive", className)}
      {...props}
    >
      {body}
    </p>
  )
})
FormMessage.displayName = "FormMessage"


const FormErrorMsg = React.forwardRef<HTMLDivElement, SigninErrorProps>(
  ({ error, className }, ref) => {
    if (!error) return null;

    return (
      <div
        ref={ref}
        className={clsx(
          'h-[50px] min-h-[50px] max-h-[100px] w-full rounded-lg  bg-red-500 inline-block flex justify-start items-center gap-2 p-1',
          className
        )}
      >
        <AlertCircle className="bg-red-500 w-[15px] h-[20px]  " />
        <div className='w-full h-full flex justify-center items-center bg-inherit text-secondary text-[1rem]'>{error}</div>
      </div>
    );
  }
);

FormErrorMsg.displayName = 'FormErrorMsg';




function PasswordInput({
  password,
  setPassword,
  setError = () => { },
  placeholder = 'Password',
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const toggleRef = useRef<HTMLDivElement>(null);

  return (
    <div className="w-full h-[30px] p-[5px] bg-customgreys-primarybg rounded-md flex flex-row justify-between items-center">
      <div
        ref={toggleRef}
        onClick={() => setVisible((prev) => !prev)}
        className="cursor-pointer flex justify-center items-center"
      >
        {visible ? (
          <EyeOff size='1.3rem' className="text-primary-50 text-[1rem]" />
        ) : (
          <Eye  size='1.3rem' className="text-primary-50 text-[1rem]" />
        )}
      </div>

      <input
        type={visible ? 'text' : 'password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder={placeholder}
        required
        onFocus={() => setError('')}
        className="w-[90%] h-[30px] p-[5px] bg-customgreys-primarybg border-none text-white-50 text-[0.8rem] outline-none"
      />
    </div>
  );
}


const FormField2 = ({ label, value, onChange, editMode, type = 'text', placeholder, required = false }:{label?:string,value?:any,onChange?:any, editMode?:any, type?:string, placeholder?:string,required?:boolean}) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {editMode ? (
      type === 'textarea' ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
        />
      ) : type === 'select' ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          {placeholder && <option value="">{placeholder}</option>}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
      )
    ) : (
      <p className="text-gray-900">{value || 'Not set'}</p>
    )}
  </div>
);

const ArrayField = ({ label, items, onAdd, onRemove, editMode, placeholder, colorClass, showIcon }:{label?:string,items?:any,onAdd?:any,onRemove?:any,editMode?:any,placeholder?:string,colorClass?:any,showIcon?:any}) => {
  const [inputValue, setInputValue] = useState('');

  const handleAdd = () => {
    if (inputValue.trim()) {
      onAdd(inputValue);
      setInputValue('');
    }
  };

  const handleKeyPress = (e:any) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd();
    }
  };

  const IconComponent = showIcon;

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{label}</h3>
      
      {editMode ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={placeholder}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleAdd}
              className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={16} />
            </button>
          </div>
          
          {items.length > 0 && (
            <div className="space-y-2">
              {items.map((item:any, index:number) => (
                <div key={index} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                  <span className="flex-1 text-gray-900">{item}</span>
                  <button
                    onClick={() => onRemove(index)}
                    className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {items?.length > 0 ? (
            items.map((item:any, index:number) => (
              <div key={index} className={`flex items-center gap-2 px-3 py-1 ${colorClass} rounded-full text-sm`}>
                {IconComponent && <IconComponent size={14} />}
                <span>{item}</span>
              </div>
            ))
          ) : (
            <span className="text-gray-500">No {label?.toLowerCase()} added</span>
          )}
        </div>
      )}
    </div>
  );
};


export {
  useFormField,
  Form,
  FormItem,
  FormLabel,
  FormControl,
  FormDescription,
  FormMessage,
  FormErrorMsg,
  FormField,
  FormField2,
  ArrayField,
  PasswordInput
}
