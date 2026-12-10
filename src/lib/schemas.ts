

import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
  password: z.string().min(1, { message: "La contraseña es requerida." }),
  remember: z.boolean().default(false).optional(),
});

export const productCategorySchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  slug: z.string().min(2, { message: "El slug debe tener al menos 2 caracteres." }).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: "El slug solo puede contener letras minúsculas, números y guiones." }),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export const businessCategorySchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  type: z.enum(["restaurant", "store", "service"], { required_error: "Debes seleccionar un tipo."}),
  active: z.boolean().default(true),
});

const permissionActionSchema = z.object({
  can_create: z.boolean().default(false),
  can_read: z.boolean().default(false),
  can_update: z.boolean().default(false),
  can_delete: z.boolean().default(false),
});

export const roleSchema = z.object({
    name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
    permissions: z.record(permissionActionSchema),
});


const phoneRegex = /^(?:\+?52)?(\d{10})$/;

const getPhoneDigits = (phone: string) => phone.replace(/\D/g, "");

const isValidMxPhone = (phone: string) => {
  const digits = getPhoneDigits(phone);
  return digits.length === 10 || (digits.length === 12 && digits.startsWith("52"));
};

const normalizePhone = (phone: string) => {
  if (!phone) return phone;

  const digits = getPhoneDigits(phone);

  if (digits.length === 10) {
    return `+52${digits}`;
  }

  if (digits.length === 12 && digits.startsWith("52")) {
    return `+${digits}`;
  }

  const match = phone.match(phoneRegex);
  if (match) {
    return `+52${match[1]}`;
  }

  return phone.trim();
};

const mxPhoneSchema = (requiredMessage = "El teléfono es requerido.") =>
  z.string()
    .trim()
    .min(1, { message: requiredMessage })
    .refine(isValidMxPhone, {
      message: "Ingresa un número de WhatsApp válido de 10 dígitos, con o sin prefijo +52.",
    })
    .transform(normalizePhone);

// Mínimo 8 caracteres, y al menos una mayúscula, un número o un símbolo.
export const passwordRegex = /^(?=.*[A-Z\d@$!%*?&]).{8,}$/;

const baseUserSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  email: z.string().email(),
  role_id: z.string({ required_error: "Debe seleccionar un rol."}),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export const userSchema = baseUserSchema.extend({
  password: z.string().regex(passwordRegex, { message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo." }),
  passwordConfirmation: z.string(),
}).refine(data => data.password === data.passwordConfirmation, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirmation"],
});

export const updateUserSchema = baseUserSchema.extend({
  password: z.string().optional(),
  passwordConfirmation: z.string().optional(),
}).refine(data => {
    if (data.password && data.password.length > 0) {
        return data.password === data.passwordConfirmation;
    }
    return true;
}, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirmation"],
}).refine(data => {
    if (data.password && data.password.length > 0) {
        return passwordRegex.test(data.password);
    }
    return true;
}, {
    message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo.",
    path: ["password"],
});

const isClient = typeof window !== 'undefined';
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ACCEPTED_DOCUMENT_TYPES = [...ACCEPTED_IMAGE_TYPES, "application/pdf"];

const fileSchema = (message: string) => 
  isClient
    ? z.union([
        z.string().url().nullable(),
        z.instanceof(FileList, { message })
            .refine((files) => !files || files.length === 0 || files[0].size <= MAX_FILE_SIZE, `El tamaño máximo es 5MB.`)
            .refine((files) => !files || files.length === 0 || ACCEPTED_DOCUMENT_TYPES.includes(files[0].type), "Solo se permiten formatos .jpg, .png y .pdf")
            .nullable()
      ])
    : z.any().nullable();

const imageFileSchema = (message: string) =>
  isClient
    ? z.union([
        z.string().url().nullable(),
        z.instanceof(File, { message }).nullable(),
        z.instanceof(FileList).transform(val => val.length > 0 ? val.item(0) : null).nullable()
      ])
      .refine(file => !file || typeof file === 'string' || file.size <= MAX_FILE_SIZE, `El tamaño máximo de imagen es 5MB.`)
      .refine(file => !file || typeof file === 'string' || ACCEPTED_IMAGE_TYPES.includes(file.type), "Solo se permiten formatos .jpg, .png y .webp")
    : z.any().nullable();

const requiredNumberSchema = (message: string) =>
  z.coerce.number({
    required_error: message,
    invalid_type_error: message,
  });

const optionalNullableStringSchema = () =>
  z.preprocess(
    (value) => (value === null || value === undefined ? "" : value),
    z.string().optional(),
  );

const optionalNullableUrlSchema = () =>
  z.preprocess(
    (value) => (value === null || value === undefined ? "" : value),
    z.string().url({ message: "Por favor, ingresa una URL válida." }).optional().or(z.literal("")),
  );

const businessAccountCreationBaseSchema = z.object({
  owner_name: z.string().min(2, { message: "Tu nombre completo es requerido." }),
  email: z.string().email({ message: "Por favor, ingresa un email válido." }),
  password: z.string().regex(passwordRegex, { message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo." }),
  passwordConfirmation: z.string(),
});

const passwordsMatchRefinement = {
  message: "Las contraseñas no coinciden.",
  path: ["passwordConfirmation"],
};

// Esquema del servidor (API de creación de cuenta de negocio).
export const businessAccountCreationSchema = businessAccountCreationBaseSchema.refine(
  data => data.password === data.passwordConfirmation,
  passwordsMatchRefinement,
);

// Paso 1 del registro de negocio (solo cliente): agrega la aceptación de términos.
export const businessAccountCreationClientSchema = businessAccountCreationBaseSchema.extend({
  accepted_terms: z.literal(true, {
    errorMap: () => ({ message: "Debes aceptar los Términos y Condiciones para crear tu cuenta." }),
  }),
}).refine(data => data.password === data.passwordConfirmation, passwordsMatchRefinement);

export const businessInfoSchema = z.object({
  name: z.string().min(2, { message: "El nombre del negocio es requerido." }),
  type: z.enum(["restaurant", "store", "service"], { required_error: "Debes seleccionar un tipo de negocio."}),
  category_id: z.string({ required_error: "Debes seleccionar una categoría." }).min(1, "Debes seleccionar una categoría."),
  logo_url: imageFileSchema("El logo es requerido.").optional(),
  // New fields
  delivery_time_min: z.coerce.number().min(0, "Debe ser un número positivo.").optional(),
  delivery_time_max: z.coerce.number().min(0, "Debe ser un número positivo.").optional(),
  has_delivery_service: z.boolean().optional(),
  average_ticket: z.coerce.number().min(0, "Debe ser un número positivo.").optional(),
  weekly_demand: z.enum(['nuevo', '0-10', '11-50', '51-100', '101-200', '201-500', 'mas de 500']).optional(),
  business_photo_facade_url: imageFileSchema("La foto de la fachada es requerida.").optional(),
  business_photo_interior_url: imageFileSchema("La foto del interior es requerida.").optional(),
  digital_menu_url: fileSchema("El menú es requerido.").optional(),
}).refine(data => {
    if (data.delivery_time_min && data.delivery_time_max) {
        return data.delivery_time_max >= data.delivery_time_min;
    }
    return true;
}, {
    message: "El tiempo máximo debe ser mayor o igual al mínimo.",
    path: ["delivery_time_max"],
});

export const locationInfoSchema = z.object({
  phone_whatsapp: z.string().min(10, "El teléfono es requerido."),
  address_line: z.string().min(5, { message: "La dirección es requerida." }),
  neighborhood: z.string().min(3, { message: "La colonia es requerida." }),
  city: z.string().min(3, { message: "La ciudad es requerida." }),
  state: z.string().min(2, { message: "El estado es requerido." }),
  zip_code: z.string().regex(/^\d{5}$/, { message: "El código postal debe ser de 5 dígitos." }),
  latitude: z.number({ required_error: "La latitud es requerida." }),
  longitude: z.number({ required_error: "La longitud es requerida." }),
});

export const submitBusinessSchema = z.object({
  tax_id: z.string().optional(),
  website: z.string().url({ message: "Por favor, ingresa una URL válida." }).optional().or(z.literal('')),
  instagram: z.string().optional(),
  owner_ine_front_url: imageFileSchema("El frente del INE es requerido.").optional(),
  owner_ine_back_url: imageFileSchema("El reverso del INE es requerido.").optional(),
  tax_situation_proof_url: fileSchema("La constancia de situación fiscal es requerida.").optional(),
});


export const businessSchema = z.object({
    id: z.string().optional(),
    name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
    type: z.enum(["restaurant", "store", "service"], { required_error: "Debes seleccionar un tipo."}),
    category_id: z.string({ required_error: "Debes seleccionar una categoría." }).min(1, { message: "Debes seleccionar una categoría." }),
    zone_id: z.string({ required_error: "Debes seleccionar una zona." }).min(1, { message: "Debes seleccionar una zona." }),
    email: z.string().email({ message: "Por favor, ingresa un email válido." }),
    owner_name: z.string().min(2, { message: "El nombre del contacto debe tener al menos 2 caracteres." }),
    phone_whatsapp: mxPhoneSchema("El teléfono / WhatsApp es requerido."),
    address_line: z.string().min(5, { message: "La dirección debe tener al menos 5 caracteres." }),
    neighborhood: z.string().min(3, { message: "La colonia debe tener al menos 3 caracteres." }),
    city: z.string().min(3, { message: "La ciudad debe tener al menos 3 caracteres." }),
    state: z.string().min(2, { message: "El estado debe tener al menos 2 caracteres." }),
    zip_code: z.string().regex(/^\d{5}$/, { message: "El código postal debe ser de 5 dígitos." }),
    latitude: requiredNumberSchema("La latitud es requerida."),
    longitude: requiredNumberSchema("La longitud es requerida."),
    tax_id: optionalNullableStringSchema(),
    website: optionalNullableUrlSchema(),
    instagram: optionalNullableStringSchema(),
    logo_url: imageFileSchema("Logo opcional.").optional(),
    notes: z.preprocess(
      (value) => (value === null || value === undefined ? "" : value),
      z.string().max(500, { message: "Las notas no pueden exceder los 500 caracteres." }).optional(),
    ),
    status: z.enum(["ACTIVE", "INACTIVE", "PENDING_REVIEW", "INCOMPLETE"]),
    api_enabled: z.boolean().default(false),
    
    delivery_time_min: requiredNumberSchema("El tiempo mínimo de entrega es requerido.").min(0, "Debe ser un número positivo."),
    delivery_time_max: requiredNumberSchema("El tiempo máximo de entrega es requerido.").min(0, "Debe ser un número positivo."),
    has_delivery_service: z.boolean().default(false),
    average_ticket: requiredNumberSchema("El ticket promedio es requerido.").min(0, "Debe ser un número positivo."),
    weekly_demand: z.enum(['nuevo', '0-10', '11-50', '51-100', '101-200', '201-500', 'mas de 500'], {
      required_error: "Debes seleccionar la demanda semanal.",
    }),
    business_photo_facade_url: imageFileSchema("Foto de fachada opcional.").optional(),
    business_photo_interior_url: imageFileSchema("Foto de interior opcional.").optional(),
    digital_menu_url: fileSchema("Menú opcional.").optional(),
    owner_ine_front_url: imageFileSchema("INE frontal opcional.").optional(),
    owner_ine_back_url: imageFileSchema("INE reverso opcional.").optional(),
    tax_situation_proof_url: fileSchema("Constancia fiscal opcional.").optional(),
    password: z.string().optional(),
    passwordConfirmation: z.string().optional(),
}).refine(data => {
    return data.delivery_time_max >= data.delivery_time_min;
}, {
    message: "El tiempo máximo debe ser mayor o igual al mínimo.",
    path: ["delivery_time_max"],
}).refine(data => {
    if (data.password && data.password.length > 0) {
        return passwordRegex.test(data.password);
    }
    return true;
}, {
    message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo.",
    path: ["password"],
}).refine(data => {
    if (data.password && data.password.length > 0) {
        return data.password === data.passwordConfirmation;
    }
    return true;
}, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirmation"],
});


// Schema for the server-side validation of the initial account creation
const riderAccountCreationBaseSchema = z.object({
    firstName: z.string().min(2, { message: "El nombre es requerido." }),
    lastName: z.string().min(2, { message: "El apellido paterno es requerido." }),
    email: z.string().email({ message: "Por favor, ingresa un email válido." }),
    phoneE164: mxPhoneSchema("El número de WhatsApp es requerido."),
    password: z.string().regex(passwordRegex, { message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo." }),
    passwordConfirmation: z.string(),
});

export const riderAccountCreationSchema = riderAccountCreationBaseSchema.refine(
    data => data.password === data.passwordConfirmation,
    passwordsMatchRefinement,
);

// Paso 1 del registro de repartidor (solo cliente): agrega la aceptación de términos.
export const riderAccountCreationClientSchema = riderAccountCreationBaseSchema.extend({
  accepted_terms: z.literal(true, {
    errorMap: () => ({ message: "Debes aceptar los Términos y Condiciones para crear tu cuenta." }),
  }),
}).refine(data => data.password === data.passwordConfirmation, passwordsMatchRefinement);


// This is the full schema for client-side validation
export const riderApplicationBaseSchema = z.object({
    // Step 1
    first_name: z.string().min(2, { message: "El nombre es requerido." }),
    last_name: z.string().min(2, { message: "El apellido paterno es requerido." }),
    email: z.string().email({ message: "Por favor, ingresa un email válido." }),
    phone_e164: mxPhoneSchema(),
    password: z.string().regex(passwordRegex, { message: "La contraseña debe tener al menos 8 caracteres y una mayúscula, un número o un símbolo." }),
    passwordConfirmation: z.string(),
    
    // Step 2
    motherLastName: z.string().optional(),
    birthDate: z.date({ required_error: "La fecha de nacimiento es requerida." }).refine(d => new Date().getFullYear() - d.getFullYear() >= 18, { message: "Debes ser mayor de 18 años." }),
    zone_id: z.string({ required_error: "La zona es requerida." }),
    address: z.string().min(5, { message: "La dirección es requerida." }),
    ineFrontUrl: fileSchema("El frente del INE es requerido."),
    ineBackUrl: fileSchema("El reverso del INE es requerido."),
    proofOfAddressUrl: fileSchema("El comprobante de domicilio es requerido."),
    
    // Step 3
    ownership: z.enum(['propia', 'rentada', 'prestada'], { required_error: "Debes seleccionar una opción." }),
    brand: z.enum(['Italika', 'Yamaha', 'Honda', 'Vento', 'Veloci', 'Suzuki', 'Otra'], { required_error: "La marca es requerida." }),
    brandOther: z.string().optional(),
    year: z.coerce.number({ required_error: "El año es requerido." }).min(2010).max(new Date().getFullYear() + 1),
    model: z.string().min(1, { message: "El modelo es requerido." }),
    color: z.string().min(2, { message: "El color es requerido." }),
    plate: z.string().min(4, { message: "La placa es requerida." }),
    licenseFrontUrl: fileSchema("El frente de la licencia es requerido."),
    licenseBackUrl: fileSchema("El reverso de la licencia es requerido."),
    licenseValidUntil: z.date({ required_error: "La vigencia de la licencia es requerida." }).min(new Date(), { message: "La licencia no puede estar vencida." }),
    circulationCardFrontUrl: fileSchema("El frente de la tarjeta de circulación es requerido."),
    circulationCardBackUrl: fileSchema("El reverso de la tarjeta de circulación es requerido."),
    motoPhotoFront: imageFileSchema("La foto frontal de la moto es requerida."),
    motoPhotoBack: imageFileSchema("La foto trasera de la moto es requerida."),
    motoPhotoLeft: imageFileSchema("La foto del lado izquierdo es requerida."),
    motoPhotoRight: imageFileSchema("La foto del lado derecho es requerida."),

    // Step 4
    insurer: z.string().min(2, { message: "La aseguradora es requerida." }),
    policyNumber: z.string().min(5, { message: "El número de póliza es requerido." }),
    policyValidUntil: z.date({ required_error: "La vigencia de la póliza es requerida." }).min(new Date(), { message: "La póliza no puede estar vencida." }),
    policyFirstPageUrl: fileSchema("La primera página de la póliza es requerida."),

    // Step 5
    hasHelmet: z.boolean().default(false),
    hasUniform: z.boolean().default(false),
    hasBox: z.boolean().default(false),

    // Step 6
    avatar1x1Url: imageFileSchema("La foto de perfil es requerida.").optional(),
});

// Paso final del registro de repartidores (solo cliente; el servidor no usa este esquema).
export const submitRiderSchema = riderApplicationBaseSchema.pick({
  avatar1x1Url: true,
}).refine((data) => {
  const avatar = data.avatar1x1Url;
  if (typeof avatar === 'string') {
    return avatar.trim().length > 0;
  }
  if (typeof File !== 'undefined' && avatar instanceof File) {
    return avatar.size > 0;
  }
  return typeof FileList !== 'undefined' && avatar instanceof FileList && avatar.length > 0;
}, {
  message: "La foto de perfil es requerida.",
  path: ["avatar1x1Url"],
});

export const riderApplicationSchema = riderApplicationBaseSchema.refine(data => data.password === data.passwordConfirmation, {
    message: "Las contraseñas no coinciden.",
    path: ["passwordConfirmation"],
});

const optionalEditValue = <T,>(schema: z.ZodType<T>) =>
  z.preprocess((value) => (value === '' || value === null ? undefined : value), schema.optional());

const optionalEditString = (message: string, min = 1) =>
  optionalEditValue(z.string().min(min, { message }));

const optionalEditEnum = <T extends [string, ...string[]]>(values: T) =>
  optionalEditValue(z.enum(values));

const optionalEditDate = (message: string) =>
  z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.date({ required_error: message }).optional(),
  );

const optionalEditAdultDate = () =>
  z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.date({ required_error: "La fecha de nacimiento es requerida." })
      .refine(
        (date) => !date || new Date().getFullYear() - date.getFullYear() >= 18,
        { message: "Debes ser mayor de 18 años." }
      )
      .optional(),
  );

const optionalEditPhone = () =>
  z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    mxPhoneSchema("El número de WhatsApp es requerido.").optional(),
  );

export const riderAdminUpdateSchema = riderApplicationBaseSchema
  .partial()
  .extend({
    first_name: optionalEditString("El nombre debe tener al menos 2 caracteres.", 2),
    last_name: optionalEditString("El apellido paterno debe tener al menos 2 caracteres.", 2),
    motherLastName: optionalEditString("El apellido materno debe tener al menos 2 caracteres.", 2),
    birthDate: optionalEditAdultDate(),
    zone_id: optionalEditValue(z.string().optional()),
    address: optionalEditString("La dirección debe tener al menos 5 caracteres.", 5),
    ineFrontUrl: optionalEditValue(fileSchema("El frente del INE es requerido.")),
    ineBackUrl: optionalEditValue(fileSchema("El reverso del INE es requerido.")),
    proofOfAddressUrl: optionalEditValue(fileSchema("El comprobante de domicilio es requerido.")),
    ownership: optionalEditEnum(['propia', 'rentada', 'prestada']),
    brand: optionalEditEnum(['Italika', 'Yamaha', 'Honda', 'Vento', 'Veloci', 'Suzuki', 'Otra']),
    brandOther: optionalEditString("La marca debe tener al menos 2 caracteres.", 2),
    year: z.preprocess(
      (value) => (value === '' || value === null ? undefined : value),
      z.coerce.number().min(2010).max(new Date().getFullYear() + 1).optional(),
    ),
    model: optionalEditString("El modelo debe tener al menos 1 caracter."),
    color: optionalEditString("El color debe tener al menos 2 caracteres.", 2),
    plate: optionalEditString("La placa debe tener al menos 4 caracteres.", 4),
    licenseFrontUrl: optionalEditValue(fileSchema("El frente de la licencia es requerido.")),
    licenseBackUrl: optionalEditValue(fileSchema("El reverso de la licencia es requerido.")),
    licenseValidUntil: optionalEditDate("La vigencia de la licencia es requerida."),
    circulationCardFrontUrl: optionalEditValue(fileSchema("El frente de la tarjeta de circulación es requerido.")),
    circulationCardBackUrl: optionalEditValue(fileSchema("El reverso de la tarjeta de circulación es requerido.")),
    motoPhotoFront: optionalEditValue(imageFileSchema("La foto frontal de la moto es requerida.")),
    motoPhotoBack: optionalEditValue(imageFileSchema("La foto trasera de la moto es requerida.")),
    motoPhotoLeft: optionalEditValue(imageFileSchema("La foto del lado izquierdo es requerida.")),
    motoPhotoRight: optionalEditValue(imageFileSchema("La foto del lado derecho es requerida.")),
    insurer: optionalEditString("La aseguradora debe tener al menos 2 caracteres.", 2),
    policyNumber: optionalEditString("El número de póliza debe tener al menos 5 caracteres.", 5),
    policyValidUntil: optionalEditDate("La vigencia de la póliza es requerida."),
    policyFirstPageUrl: optionalEditValue(fileSchema("La primera página de la póliza es requerida.")),
    avatar1x1Url: optionalEditValue(imageFileSchema("La foto de perfil es requerida.")),
    status: optionalEditEnum(['pending_review', 'approved', 'rejected', 'inactive', 'incomplete']),
    phone_e164: optionalEditPhone(),
  });


export const zoneSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  geofence: z.array(z.object({ lat: z.number(), lng: z.number() })).min(3, 'La geocerca debe tener al menos 3 puntos.').optional(),
});

export const areaSchema = z.object({
  id: z.string(),
  zone_id: z.string(),
  name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  color: z.string().optional(),
  geofence: z.array(z.object({ lat: z.number(), lng: z.number() })).min(3, { message: 'La geocerca debe tener al menos 3 puntos.' }),
});

export const planSchema = z.object({
    name: z.string().min(3, { message: "El nombre debe tener al menos 3 caracteres." }),
    price: z.coerce.number().min(0, { message: "El precio debe ser un valor positivo." }),
    validity: z.enum(['mensual', 'quincenal', 'semanal', 'trimestral', 'semestral', 'anual']),
    rider_fee: z.coerce.number().min(0, { message: "La cuota debe ser un valor positivo." }),
    fee_per_km: z.coerce.number().min(0, { message: "La cuota por km debe ser un valor positivo." }),
    min_shipping_fee: z.coerce.number().min(0, { message: "La cuota mínima de envío debe ser un valor positivo." }),
    min_distance: z.coerce.number().min(0, { message: "La distancia mínima debe ser un valor positivo." }),
    details: z.string().max(280, { message: "Los detalles no pueden exceder los 280 caracteres." }).optional(),
});

export const productSchema = z.object({
  name: z.string().min(2, { message: "El nombre debe tener al menos 2 caracteres." }),
  description: z.string().max(500, "La descripción no puede exceder los 500 caracteres.").optional(),
  sku: z.string().optional(),
  price: z.coerce.number().min(0, { message: "El precio debe ser positivo." }),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  business_id: z.string({ required_error: "Debe seleccionar un negocio." }).min(1, { message: "Debe seleccionar un negocio." }),
  category_id: z.string({ required_error: "Debe seleccionar una categoría." }).min(1, { message: "Debe seleccionar una categoría." }),
  image_url: imageFileSchema("La imagen del producto es opcional.").optional(),
});

export const newCustomerSchema = z.object({
  business_id: z.string({ required_error: "Debe seleccionar un negocio." }).min(1, "Debe seleccionar un negocio."),
  first_name: z.string().min(2, "El nombre es requerido."),
  last_name: z.string().min(2, "El apellido es requerido."),
  phone: z.string().min(10, "El teléfono debe tener al menos 10 dígitos."),
  email: z.string().email("El email no es válido.").optional().or(z.literal('')),
});

export const customerAddressSchema = z.object({
  id: z.string().optional(),
  customer_id: z.string(),
  address: z.string().min(5, "La dirección completa es requerida."),
  street: z.string().optional(),
  house_number: z.string().optional(),
  reference: z.string().max(1000, "La referencia no puede exceder los 1000 caracteres.").optional(),
  neighborhood: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zip_code: z.string().optional(),
  latitude: z.number({ required_error: "La latitud es requerida." }),
  longitude: z.number({ required_error: "La longitud es requerida." }),
  is_primary: z.boolean().default(false),
});

export const businessBranchSchema = z.object({
    id: z.string(),
    business_id: z.string(),
    name: z.string().min(3, { message: "El nombre de la sucursal es requerido." }),
    phone_contact: z.string().optional(),
    address_line: z.string().min(5, { message: "La dirección es requerida." }),
    neighborhood: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    zip_code: z.string().regex(/^\d{5}$/, { message: "El código postal debe ser de 5 dígitos." }).optional(),
    latitude: z.coerce.number({ required_error: "La latitud es requerida." }),
    longitude: z.coerce.number({ required_error: "La longitud es requerida." }),
    status: z.enum(["ACTIVE", "INACTIVE"]).default("ACTIVE"),
});
