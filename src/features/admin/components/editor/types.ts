import type { FormErrors, ProductFormState } from "../../productForm";

export type FormPatch = Partial<ProductFormState>;
export type UpdateForm = (patch: FormPatch | ((form: ProductFormState) => FormPatch)) => void;

export interface SectionProps {
  form: ProductFormState;
  update: UpdateForm;
  errors: FormErrors;
}
