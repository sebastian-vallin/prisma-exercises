// Start by installing the project with `npm install`
// Set your connection string in the `.env` file
// Set up your schema.prisma file
// Generate the client with `npx prisma generate`
// Update the database with with `npx prisma migrate dev`
// Run the app with `npm run start`

import { input, number, select } from "@inquirer/prompts";
import { PrismaClient } from "./generated/prisma";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = `${process.env.DATABASE_URL}`;
if (!connectionString) {
  throw new Error('Could not find "DATABASE_URL" in your .env file');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function addMovie(): Promise<void> {
 const title= await input({
  message: "Enter movie title:", 
 });
 const yearAnswer= await input({
  message: "Enter movie year:",
 });
 const year = Number(yearAnswer);
 if (!title.trim() || !Number.isInteger(year) || year <= 0)  {
    console.log("Please enter a valid title and year.");
    return;
  }
  const genreIds: number[] = [];
  let addMoreGenres = true;
  while (addMoreGenres) {
    const genreName = await input({
      message: "Enter movie genre:",
    });
    if (!genreName.trim()) {
      console.log("Genre name cannot be empty.");
      continue;
    }
    const genre = await prisma.genre.upsert({
      where: {
         name: genreName.trim() ,
      },
      update: {},
      create: {
        name: genreName.trim(),
      },
    
  });
  if (!genreIds.includes(genre.id)) {
      genreIds.push(genre.id); 
     }
     const answer = await select({
      message: "Do you want to add another genre?",
      choices: [
        { name: "Yes", value: "yes"},
        { name: "No", value: "no"},
      ],
     });
     addMoreGenres = answer === "yes";
  }
  const movie = await prisma.movie.create({
    data: {
      title: title.trim(),
      year: year,
      genres: {
        connect: genreIds.map((id) => ({ id })),
        },
      },
    include: {
      genres: true,
    },
  });
  console.log("Movie created successfully!");
  console.log(movie);
}

async function updateMovie(): Promise<void> {
  const idAnswer = await input({
  message: "Enter movie ID to update:",
});
const id = Number(idAnswer);
if (!Number.isInteger(id) || id <= 0) {
  console.log("Please enter a valid movie ID.");
  return;
}
const existingMovie = await prisma.movie.findUnique({
  where: { id },
});
if (!existingMovie) {
  console.log("Movie not found.");
  return;
}
const title = await input({
  message: "Enter new movie title:",
});
const yearAnswer = await input({
  message: "Enter new movie year:",
});
const year = Number(yearAnswer);
if (!title.trim() || !Number.isInteger(year) || year <= 0) {
  console.log("Please enter a valid title and year.");
  return;
}
const updatedMovie = await prisma.movie.update({
  where: { id },
  data: {
    title: title.trim(),
    year: year,
  },
  include: {
    genres: true,
  },
});
console.log("Movie updated successfully!");
console.log(updatedMovie);
}

async function deleteMovie(): Promise<void> {
const idAnswer = await input({
  message: "Enter movie ID to delete:",
});
const id = Number(idAnswer);
if (!Number.isSafeInteger(id) || id <= 0) {
  console.log("Please enter a valid movie ID.");
  return;
}
const existingMovie = await prisma.movie.findUnique({
  where: { id},
});
if (!existingMovie){
  console.log("Movie not found.");
  return;
}
const deletedMovie = await prisma.movie.delete({
  where: { id },
});
console.log("Movie deleted successfully!");
console.log(deletedMovie);
}
async function listMovies(): Promise<void> {
  const movies = await prisma.movie.findMany({
    include: {genres: true},
      take: 10,
  });
   console.log("List of movies:");
   for (const movie of movies) {
     console.log(
      `ID: ${movie.id} | Title: ${movie.title} | Year: ${movie.year} | Genres: ${
        movie.genres.map((genre) => genre.name).join (", ")
      }`
    );
   }
}

async function listMovieById(): Promise<void> {
  const idAnswer= await input({
    message: "Enter movie ID:",
  });
  const id = Number(idAnswer);
  if (!Number.isInteger(id) || id <= 0) {
    console.log("Please enter a valid movie ID.");
    return;
  }
  const movie = await prisma.movie.findFirst({
    where: { id },
    include: { genres: true },
  });
  if (!movie) {
    console.log("Movie not found.");
    return;
  }
  console.log("Movie details:");
  console.log(
    `ID: ${movie.id} | Title: ${movie.title} | Year: ${movie.year} | Genres: ${
      movie.genres.map((genre) => genre.name).join(", ") || "No genres"
    }`
  );
}

async function listMovieByGenre(): Promise<void> {
  const genreName = await input({
    message: "Enter genre name:",
  });
  if (!genreName.trim()) {
    console.log("Please enter a valid genre name.");
    return;
  }
  const selctedGenre = await prisma.genre.findUnique({
    where: {
      name: genreName.trim(),
    },
  });
  if (!selctedGenre) {
    console.log("Genre not found.");
    return;
  }
  const movies = await prisma.movie.findMany({
    where: {
      genres: {
        some: {
          id: selctedGenre.id,
        },
      },
    },
    include: { genres: true },
      take: 10,
  });
  if (movies.length === 0) {
    console.log("No movies found for the genre.");
    return;
  }
  console.log(`Movies with genre: ${selctedGenre.name}`);
    for (const movie of movies) {
      console.log(
        `ID: ${movie.id} | Title: ${movie.title} | Year: ${movie.year} | Genres: ${
          movie.genres.map((g) => g.name).join(", ")
        }`
      );
    }
  }

async function addGenre(): Promise<void> {
  const name = await input({
    message: "Enter genre name:",
  });
  if (!name.trim()) {
    console.log("Please enter a valid genre name.");
    return;
  }
  const genre = await prisma.genre.create({
    data: {
      name: name.trim(),
    },
  });
  console.log("Genre created successfully!");
  console.log(genre);
    }

async function exitProgram(): Promise<never> {
  await prisma.$disconnect();
  process.exit(0);
}

const choices = [
  { name: "Add movie", value: addMovie },
  { name: "Update movie", value: updateMovie },
  { name: "Delete movie", value: deleteMovie },
  { name: "List all movies", value: listMovies },
  { name: "Get movie by ID", value: listMovieById },
  { name: "Get movies by Genre", value: listMovieByGenre },
  { name: "Add genre", value: addGenre },
  { name: "Exit", value: exitProgram },
] as const;

while (true) {
  try {
    console.clear();

    const action = await select({
      message: "Select an action:",
      choices: choices,
      loop: false,
    });

    await action();
  } catch (error) {
    console.error("An error occurred:", error);
    console.log("Please try again.");
  } finally {
    console.log();
    void (await input({
      message: "Press Enter to continue...",
      theme: {
        prefix: "",
      },
    }));
  }
}
