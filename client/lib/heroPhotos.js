// Header photos for inner pages, from Wikimedia Commons. CC BY / CC BY-SA licences require the
// credit shown on the page; the resized copies in public/heroes are shared under the same licence.
import about from "@/public/heroes/about.jpg";
import classes from "@/public/heroes/classes.jpg";
import gallery from "@/public/heroes/gallery.jpg";
import contact from "@/public/heroes/contact.jpg";

export const heroPhotos = {
  about: {
    src: about,
    position: "center 40%",
    credit: {
      author: "Robyn Budlender",
      license: "CC0",
      licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
      source: "https://commons.wikimedia.org/wiki/File:Children%27s_books_(Unsplash).jpg",
    },
  },
  classes: {
    src: classes,
    position: "center 62%",
    credit: {
      author: "perpetual.fostering",
      license: "CC BY 2.0",
      licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      source: "https://commons.wikimedia.org/wiki/File:Read%27_Spelled_out_in_wooden_learning_blocks_with_stacked_blocks_in_the_background._-_51070730562.jpg",
    },
  },
  gallery: {
    src: gallery,
    position: "center 35%",
    credit: {
      author: "Michal Klajban",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Watercolors_with_a_brush.jpg",
    },
  },
  contact: {
    src: contact,
    position: "70% 50%", // file is pre-cropped so the pencil cup sits on the right, clear of the text
    credit: {
      author: "Pinakpani",
      license: "CC BY-SA 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Colored_wood_pencils_03.jpg",
    },
  },
};
