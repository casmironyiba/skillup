'use client';

import React from 'react';
import {
  type Control,
  type ControllerRenderProps,
  type FieldValues,
  useFieldArray,
  useFormContext,
} from 'react-hook-form';
import type { LucideIcon } from 'lucide-react';
import { Edit, X, Plus } from 'lucide-react';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { registerPlugin } from 'filepond';
import { FilePond, type FilePondProps } from 'react-filepond';
import 'filepond/dist/filepond.min.css';
import FilePondPluginImagePreview from 'filepond-plugin-image-preview';
import FilePondPluginImageExifOrientation from 'filepond-plugin-image-exif-orientation';
import 'filepond-plugin-image-preview/dist/filepond-plugin-image-preview.css';

registerPlugin(FilePondPluginImageExifOrientation, FilePondPluginImagePreview);

type FieldType =
  | 'text'
  | 'email'
  | 'textarea'
  | 'number'
  | 'select'
  | 'switch'
  | 'password'
  | 'file'
  | 'multi-input';

interface FormFieldProps {
  name: string;
  label: string;
  type?: FieldType;
  placeholder?: string;
  options?: { value: string; label: string }[];
  accept?: string; // one MIME type or a comma-separated list, e.g. "image/png,image/jpeg"
  className?: string;
  labelClassName?: string;
  inputClassName?: string;
  /** @deprecated Not used: the value always comes from the form. Kept so existing callers still compile. */
  value?: string;
  disabled?: boolean;
  multiple?: boolean;
  isIcon?: boolean; // shows the small "edit" pencil next to the label
  initialValue?: string | number | boolean | string[];
  /** Help text shown under the label. */
  description?: string;
  /** Icon shown before the label (pass the component, e.g. icon={Bell}). */
  icon?: LucideIcon;
}

// Joins class names and skips empty values (so a missing className never becomes the text "undefined")
const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ');

const DEFAULT_ACCEPTED_FILE_TYPES = ['video/mp4', 'video/webm', 'video/ogg'];

const MultiInputField: React.FC<{
  name: string;
  control: Control<FieldValues>;
  placeholder?: string;
  inputClassName?: string;
  disabled?: boolean;
}> = ({ name, control, placeholder, inputClassName, disabled }) => {
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="space-y-2">
      {fields.map((item, index) => (
        <div key={item.id} className="flex items-center space-x-2">
          <FormField
            control={control}
            name={`${name}.${index}`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormControl>
                  <Input
                    {...field}
                    placeholder={placeholder}
                    disabled={disabled}
                    className={cx('border-none bg-customgreys-darkGrey p-4', inputClassName)}
                  />
                </FormControl>
                <FormMessage className="text-red-400" />
              </FormItem>
            )}
          />
          <Button
            type="button"
            onClick={() => remove(index)}
            disabled={disabled}
            variant="ghost"
            size="icon"
            aria-label={`Remove item ${index + 1}`}
            className="text-customgreys-dirtyGrey"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        onClick={() => append('')}
        disabled={disabled}
        variant="outline"
        size="sm"
        className="mt-2 text-customgreys-dirtyGrey"
      >
        <Plus className="w-4 h-4 mr-2" />
        Add Item
      </Button>
    </div>
  );
};

export const CustomFormField: React.FC<FormFieldProps> = ({
  name,
  label,
  type = 'text',
  placeholder,
  options,
  accept,
  className,
  inputClassName,
  labelClassName,
  disabled = false,
  multiple = false,
  isIcon = false,
  initialValue,
  description,
  icon: Icon,
}) => {
  const { control } = useFormContext();

  const renderFormControl = (field: ControllerRenderProps<FieldValues, string>) => {
    switch (type) {
      case 'textarea':
        return (
          <Textarea
            placeholder={placeholder}
            {...field}
            rows={3}
            disabled={disabled}
            className={cx('border-none bg-customgreys-darkGrey p-4', inputClassName)}
          />
        );

      case 'select':
        return (
          <Select
            // controlled only: passing both value and defaultValue makes React warn
            value={String(field.value ?? '')}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger className={cx('w-full border-none bg-customgreys-primarybg p-4', inputClassName)}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent className="w-full bg-customgreys-primarybg border-customgreys-dirtyGrey shadow">
              {options?.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="cursor-pointer hover:!bg-gray-100 hover:!text-customgreys-darkGrey"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'switch':
        return (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              {Icon && <Icon className="mt-0.5 size-5 shrink-0 text-customgreys-dirtyGrey" aria-hidden="true" />}
              <div className="space-y-0.5">
                <FormLabel htmlFor={name} className={labelClassName}>
                  {label}
                </FormLabel>
                {description && <p className="text-sm text-gray-500">{description}</p>}
              </div>
            </div>
            <Switch
              checked={Boolean(field.value)} // never undefined, so it is never "uncontrolled"
              onCheckedChange={field.onChange}
              disabled={disabled}
              id={name}
              className={cx('text-customgreys-dirtyGrey', inputClassName)}
            />
          </div>
        );

      case 'file': {
        const acceptedFileTypes = accept
          ? accept.split(',').map((t) => t.trim()).filter(Boolean)
          : DEFAULT_ACCEPTED_FILE_TYPES;
        // The form holds one file, or an array of files when `multiple` is set
        const current: unknown = field.value;
        const files = (Array.isArray(current) ? current : current ? [current] : []) as NonNullable<
          FilePondProps['files']
        >;

        return (
          <FilePond
            className={inputClassName}
            files={files}
            allowMultiple={multiple}
            disabled={disabled}
            onupdatefiles={(fileItems) => {
              field.onChange(multiple ? fileItems.map((item) => item.file) : fileItems[0]?.file);
            }}
            acceptedFileTypes={acceptedFileTypes}
            labelIdle={`Drag & Drop your files or <span class="filepond--label-action">Browse</span>`}
            credits={false}
          />
        );
      }

      case 'number':
        return (
          <Input
            type="number"
            placeholder={placeholder}
            {...field}
            className={cx('border-none bg-customgreys-darkGrey p-4', inputClassName)}
            disabled={disabled}
          />
        );

      case 'multi-input':
        return (
          <MultiInputField
            name={name}
            control={control}
            placeholder={placeholder}
            inputClassName={inputClassName}
            disabled={disabled}
          />
        );

      default:
        return (
          <Input
            type={type}
            placeholder={placeholder}
            {...field}
            className={cx('border-none bg-customgreys-primarybg p-4', inputClassName)}
            disabled={disabled}
          />
        );
    }
  };

  return (
    <FormField
      control={control}
      name={name}
      defaultValue={initialValue}
      render={({ field }) => (
        <FormItem className={cx(type !== 'switch' && 'rounded-md', 'relative', className)}>
          {type !== 'switch' && (
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <FormLabel className={cx('flex items-center gap-2 text-customgreys-dirtyGrey text-sm', labelClassName)}>
                  {Icon && <Icon className="size-4" aria-hidden="true" />}
                  {label}
                </FormLabel>

                {!disabled && isIcon && type !== 'file' && type !== 'multi-input' && (
                  <Edit className="size-4 text-customgreys-dirtyGrey" />
                )}
              </div>
              {description && <p className="text-sm text-gray-500">{description}</p>}
            </div>
          )}
          <FormControl>
            {renderFormControl({
              ...field,
              value: field.value !== undefined ? field.value : initialValue,
            })}
          </FormControl>
          <FormMessage className="text-red-400" />
        </FormItem>
      )}
    />
  );
};

