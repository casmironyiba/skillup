import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import * as z from "zod";
import React from 'react';
import { Timestamp } from "firebase/firestore";

// async function fetchCoursesAPI(category: string) {
//   const coursesRef = collection(db, "courses");
//   const q = query(coursesRef, where("category", "==", category));
//   const snapshot = await getDocs(q);
//
//   if (snapshot.empty) {
//     return [];
//   }
//
//   return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
// }

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Convert cents to formatted currency string (e.g., 4999 -> "$49.99")
function formatPrice(cents: number | undefined): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format((cents || 0));
}

// Convert dollars to cents (e.g., "49.99" -> 4999)
function dollarsToCents(dollars: string | number): number {
  const amount = typeof dollars === "string" ? parseFloat(dollars) : dollars;
  return Math.round(amount * 100);
}

// Convert cents to dollars (e.g., 4999 -> "49.99")
function centsToDollars(cents: number | undefined): string {
  return ((cents || 0) / 100).toString();
}

// Zod schema for price input (converts dollar input to cents)
const priceSchema = z.string().transform((val) => {
  const dollars = parseFloat(val);
  if (isNaN(dollars)) return "0";
  return dollarsToCents(dollars).toString();
});

const countries = [
  "Afghanistan",
  "Albania",
  "Algeria",
  "Andorra",
  "Angola",
  "Antigua and Barbuda",
  "Argentina",
  "Armenia",
  "Australia",
  "Austria",
  "Azerbaijan",
  "Bahamas",
  "Bahrain",
  "Bangladesh",
  "Barbados",
  "Belarus",
  "Belgium",
  "Belize",
  "Benin",
  "Bhutan",
  "Bolivia",
  "Bosnia and Herzegovina",
  "Botswana",
  "Brazil",
  "Brunei",
  "Bulgaria",
  "Burkina Faso",
  "Burundi",
  "Cabo Verde",
  "Cambodia",
  "Cameroon",
  "Canada",
  "Central African Republic",
  "Chad",
  "Chile",
  "China",
  "Colombia",
  "Comoros",
  "Congo (Congo-Brazzaville)",
  "Costa Rica",
  "Croatia",
  "Cuba",
  "Cyprus",
  "Czech Republic",
  "Democratic Republic of the Congo",
  "Denmark",
  "Djibouti",
  "Dominica",
  "Dominican Republic",
  "East Timor (Timor-Leste)",
  "Ecuador",
  "Egypt",
  "El Salvador",
  "Equatorial Guinea",
  "Eritrea",
  "Estonia",
  "Eswatini",
  "Ethiopia",
  "Fiji",
  "Finland",
  "France",
  "Gabon",
  "Gambia",
  "Georgia",
  "Germany",
  "Ghana",
  "Greece",
  "Grenada",
  "Guatemala",
  "Guinea",
  "Guinea-Bissau",
  "Guyana",
  "Haiti",
  "Honduras",
  "Hungary",
  "Iceland",
  "India",
  "Indonesia",
  "Iran",
  "Iraq",
  "Ireland",
  "Israel",
  "Italy",
  "Jamaica",
  "Japan",
  "Jordan",
  "Kazakhstan",
  "Kenya",
  "Kiribati",
  "Kuwait",
  "Kyrgyzstan",
  "Laos",
  "Latvia",
  "Lebanon",
  "Lesotho",
  "Liberia",
  "Libya",
  "Liechtenstein",
  "Lithuania",
  "Luxembourg",
  "Madagascar",
  "Malawi",
  "Malaysia",
  "Maldives",
  "Mali",
  "Malta",
  "Marshall Islands",
  "Mauritania",
  "Mauritius",
  "Mexico",
  "Micronesia",
  "Moldova",
  "Monaco",
  "Mongolia",
  "Montenegro",
  "Morocco",
  "Mozambique",
  "Myanmar (formerly Burma)",
  "Namibia",
  "Nauru",
  "Nepal",
  "Netherlands",
  "New Zealand",
  "Nicaragua",
  "Niger",
  "Nigeria",
  "North Korea",
  "North Macedonia",
  "Norway",
  "Oman",
  "Pakistan",
  "Palau",
  "Panama",
  "Papua New Guinea",
  "Paraguay",
  "Peru",
  "Philippines",
  "Poland",
  "Portugal",
  "Qatar",
  "Romania",
  "Russia",
  "Rwanda",
  "Saint Kitts and Nevis",
  "Saint Lucia",
  "Saint Vincent and the Grenadines",
  "Samoa",
  "San Marino",
  "Sao Tome and Principe",
  "Saudi Arabia",
  "Senegal",
  "Serbia",
  "Seychelles",
  "Sierra Leone",
  "Singapore",
  "Slovakia",
  "Slovenia",
  "Solomon Islands",
  "Somalia",
  "South Africa",
  "South Korea",
  "South Sudan",
  "Spain",
  "Sri Lanka",
  "Sudan",
  "Suriname",
  "Sweden",
  "Switzerland",
  "Syria",
  "Taiwan",
  "Tajikistan",
  "Tanzania",
  "Thailand",
  "Togo",
  "Tonga",
  "Trinidad and Tobago",
  "Tunisia",
  "Turkey",
  "Turkmenistan",
  "Tuvalu",
  "Uganda",
  "Ukraine",
  "United Arab Emirates",
  "United Kingdom",
  "United States",
  "Uruguay",
  "Uzbekistan",
  "Vanuatu",
  "Vatican City",
  "Venezuela",
  "Vietnam",
  "Yemen",
  "Zambia",
  "Zimbabwe",
];

const customStyles = "text-gray-300 placeholder:text-gray-500";

function convertToSubCurrency(amount: number, factor = 100) {
  return Math.round(amount * factor);
}

const NAVBAR_HEIGHT = 48;

const courseCategories = [
  { value: "technology", label: "Technology" },
  { value: "web", label: "Web Development" },
  { value: "app", label: "App Development" },
  { value: "science", label: "Science" },
  { value: "mathematics", label: "Mathematics" },
  { value: "artificial-intelligence", label: "Artificial Intelligence" },
] as const;

const customDataGridStyles = {
  border: "none",
  backgroundColor: "#17181D",
  "& .MuiDataGrid-columnHeaders": {
    backgroundColor: "#1B1C22",
    color: "#6e6e6e",
    "& [role='row'] > *": {
      backgroundColor: "#1B1C22 !important",
      border: "none !important",
    },
  },
  "& .MuiDataGrid-cell": {
    color: "#6e6e6e",
    border: "none !important",
  },
  "& .MuiDataGrid-row": {
    backgroundColor: "#17181D",
    "&:hover": {
      backgroundColor: "#25262F",
    },
  },
  "& .MuiDataGrid-footerContainer": {
    backgroundColor: "#17181D",
    color: "#6e6e6e",
    border: "none !important",
  },
  "& .MuiDataGrid-filler": {
    border: "none !important",
    backgroundColor: "#17181D !important",
    borderTop: "none !important",
    "& div": {
      borderTop: "none !important",
    },
  },
  "& .MuiTablePagination-root": {
    color: "#6e6e6e",
  },
  "& .MuiTablePagination-actions .MuiIconButton-root": {
    color: "#6e6e6e",
  },
};

// const createCourseFormData = (
//   data: CourseFormData,
//   sections: Section[]
// ): FormData => {
//   const formData = new FormData();
//   formData.append("title", data.courseTitle);
//   formData.append("description", data.courseDescription);
//   formData.append("category", data.courseCategory);
//   formData.append("price", data.coursePrice.toString());
//   formData.append("status", data.courseStatus ? "Published" : "Draft");
//
//   const sectionsWithVideos = sections.map((section) => ({
//     ...section,
//     chapters: section.chapters.map((chapter) => ({
//       ...chapter,
//       video: chapter.video,
//     })),
//   }));
//
//   formData.append("sections", JSON.stringify(sectionsWithVideos));
//
//   return formData;
// };

// const uploadAllVideos = async (
//   localSections: Section[],
//   courseId: string,
//   getUploadVideoUrl: any
// ) => {
//   const updatedSections = localSections.map((section) => ({
//     ...section,
//     chapters: section.chapters.map((chapter) => ({
//       ...chapter,
//     })),
//   }));
//
//   for (let i = 0; i < updatedSections.length; i++) {
//     for (let j = 0; j < updatedSections[i].chapters.length; j++) {
//       const chapter = updatedSections[i].chapters[j];
//       if (chapter.video instanceof File && chapter.video.type === "video/mp4") {
//         try {
//           const updatedChapter = await uploadVideo(
//             chapter,
//             courseId,
//             updatedSections[i].sectionId,
//             getUploadVideoUrl
//           );
//           updatedSections[i].chapters[j] = updatedChapter;
//         } catch (error) {
//           console.error(
//             `Failed to upload video for chapter ${chapter.chapterId}:`,
//             error
//           );
//         }
//       }
//     }
//   }
//
//   return updatedSections;
// };

const keyDown = (refElement: any) => (event: any) => {
  if (event.keys === 'Enter') {
    refElement.curreny.focus()
  }
};

type ResetFields = {
  [key: string]: React.Dispatch<React.SetStateAction<any>>;
};

const resetFormFields = (fields: ResetFields, defaultValues: Record<string, any> = {}) => {
  Object.entries(fields).forEach(([key, setter]) => {
    setter(defaultValues[key] ?? '');
  });
};

function convertTimestamps(obj: any): any {
  if (Array.isArray(obj)) {
    return obj.map(convertTimestamps);
  }

  if (obj && typeof obj === 'object') {
    const result: Record<string, any> = {};
    for (const key in obj) {
      const value = obj[key];
      if (value instanceof Timestamp) {
        result[key] = value.toDate().toISOString(); // or `.getTime()` for number
      } else {
        result[key] = convertTimestamps(value);
      }
    }
    return result;
  }

  return obj;
}

function capitalize(str: string | undefined | null): string {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase()
}

function getInitial(str: string | undefined | null): string {
  if (!str) return ''
  return str.charAt(0).toUpperCase()
}


const isPasswordThesame = (
  password: string,
  comfirmPassword: string,
  setError: React.Dispatch<React.SetStateAction<string>>) => {
  if (password !== comfirmPassword) {
    setError('Password does not match');
    console.log('password does not match');
    return
  }
};

function serializeFirestoreData(data: any): any {
  if (data === null || data === undefined) {
    return data;
  }

  if (data.toDate && typeof data.toDate === 'function') {
    // Handle Firestore Timestamp
    return data.toDate().toISOString();
  }

  if (Array.isArray(data)) {
    return data.map(serializeFirestoreData);
  }

  if (typeof data === 'object') {
    const serialized: any = {};
    for (const key in data) {
      if (data.hasOwnProperty(key)) {
        serialized[key] = serializeFirestoreData(data[key]);
      }
    }
    return serialized;
  }

  return data;
}

const toDate = (date: any): Date => {
  if (!date) return new Date();
  if (typeof date?.toDate === 'function') return date.toDate(); // Firestore Timestamp
  if (typeof date?.seconds === 'number') return new Date(date.seconds * 1000); // plain { seconds, nanoseconds }
  if (date instanceof Date) return date;
  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
};

const formatDate = (date: any): string =>
  new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }).format(toDate(date));

const formatCurrency = (amount: number = 0, currency: string = 'USD'): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);


export { serializeFirestoreData, isPasswordThesame, customDataGridStyles, courseCategories, NAVBAR_HEIGHT, convertToSubCurrency, customStyles, countries, priceSchema, formatPrice, centsToDollars, capitalize, getInitial, convertTimestamps, resetFormFields, keyDown, cn, toDate, formatDate, formatCurrency }
