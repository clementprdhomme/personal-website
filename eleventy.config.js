const htmlmin = require("html-minifier");
const format = require("date-fns/format");

const experienceData = require("./data/experience.json");
const projectsData = require("./data/projects.json");
const educationData = require("./data/education.json");

const formatDateRange = (startDate, endDate) => {
  if (!startDate) {
    return null;
  }

  const end = endDate ? format(new Date(endDate), "MMM yyyy") : "Present";
  return `${format(new Date(startDate), "MMM yyyy")} – ${end}`;
};

const formatExperience = (experience) => {
  const startDate = experience.positions.length > 0 ? experience.positions[0].start_date : null;

  const endDate =
    experience.positions.length > 0
      ? experience.positions[experience.positions.length - 1].end_date
      : null;

  const positions = experience.positions
    .map((position, index) => ({
      ...position,
      date_range: formatDateRange(
        position.start_date,
        position.end_date || experience.positions[index + 1]?.start_date,
      ),
      other_platforms_count: position.platforms_count
        ? position.platforms_count - (position.platforms || []).length
        : 0,
    }))
    .reverse();

  const platformsCount = positions.reduce(
    (total, position) => total + (position.platforms_count || 0),
    0,
  );

  const longIntro = experience.long_intro
    ? experience.long_intro.replace("{platforms_count}", `${Math.floor(platformsCount / 5) * 5}+`)
    : experience.long_intro;

  return {
    ...experience,
    long_intro: longIntro,
    positions,
    date_range: formatDateRange(startDate, endDate),
    start_date: startDate,
    end_date: endDate,
  };
};

module.exports = (eleventyConfig) => {
  eleventyConfig.addCollection("experience", () =>
    experienceData.data.map(formatExperience).reverse(),
  );

  eleventyConfig.addCollection("work_experience", () =>
    experienceData.data
      .filter((experience) => !experience.side_activity)
      .map(formatExperience)
      .reverse(),
  );

  eleventyConfig.addCollection("projects", () => [...projectsData.data].reverse().slice(0, 4));

  eleventyConfig.addCollection("education", () =>
    educationData.data.map((education) => ({
      ...education,
      date_range: formatDateRange(education.start_date, education.end_date),
    })),
  );

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy("src/static");

  eleventyConfig.addLiquidFilter("date", (date, dateFormat) => {
    return format(new Date(date), dateFormat);
  });

  if (process.env.ELEVENTY_ENV === "production") {
    eleventyConfig.addTransform("compressHTML", function (content, outputPath) {
      if (outputPath.endsWith(".html")) {
        let minified = htmlmin.minify(content, {
          useShortDoctype: true,
          removeComments: true,
          collapseWhitespace: true,
        });
        return minified;
      }
      return content;
    });
  }

  return {
    dir: {
      input: "src",
      output: "dist",
      layouts: "layouts",
    },
    templateFormats: ["html", "md", "css"],
  };
};
