from datetime import datetime

AUTHOR = "Bob King"
SITENAME = "Ready-1"
SITESUBTITLE = "Live-event video, from shading to technical direction"
SITEDESCRIPTION = (
    "Bob King of Ready-1 handles video for live events, from shading to "
    "technical directing the whole show, with his own Live Color & Field Repair Kit."
)
SITEURL = ""

PATH = "content"

TIMEZONE = "America/New_York"

DEFAULT_LANG = "en"

FEED_ALL_ATOM = None
CATEGORY_FEED_ATOM = None
TRANSLATION_FEED_ATOM = None
AUTHOR_FEED_ATOM = None
AUTHOR_FEED_RSS = None

USE_FOLDER_AS_CATEGORY = False

STATIC_PATHS = ["pdfs", "images", "extras", "redirects"]
EXTRA_PATH_METADATA = {
    "extras/CNAME": {"path": "CNAME"},
    "extras/.nojekyll": {"path": ".nojekyll"},
    "extras/favicon.ico": {"path": "favicon.ico"},
    "extras/favicon.svg": {"path": "favicon.svg"},
    "extras/apple-touch-icon.png": {"path": "apple-touch-icon.png"},
    "extras/robots.txt": {"path": "robots.txt"},
    "extras/schema.json": {"path": "schema.json"},
    "redirects/archives.html": {"path": "archives.html"},
    "redirects/authors.html": {"path": "authors.html"},
    "redirects/categories.html": {"path": "categories.html"},
    "redirects/tags.html": {"path": "tags.html"},
    "redirects/the-history-and-science-of-color-temperature.html": {
        "path": "the-history-and-science-of-color-temperature.html"
    },
    "redirects/author/bob-king.html": {"path": "author/bob-king.html"},
    "redirects/category/concepts.html": {"path": "category/concepts.html"},
    "redirects/tag/color-theory.html": {"path": "tag/color-theory.html"},
    "redirects/tag/lighting.html": {"path": "tag/lighting.html"},
}

ARTICLE_PATHS = []
PAGE_PATHS = ["pages"]

DEFAULT_PAGINATION = False
PLUGINS = ["sitemap"]

SITEMAP = {
    "format": "xml",
    "priorities": {
        "articles": 0.5,
        "indexes": 0.5,
        "pages": 0.7,
    },
    "changefreqs": {
        "articles": "monthly",
        "indexes": "weekly",
        "pages": "monthly",
    },
    "exclude": [
        "404.html",
        "about/",
        "contact/",
        "qbo-eula/",
        "qbo-privacy/",
    ],
}

PAGE_URL = "{slug}/"
PAGE_SAVE_AS = "{slug}/index.html"

# Keep unused Pelican listing pages from being generated.
ARCHIVES_SAVE_AS = ""
AUTHORS_SAVE_AS = ""
CATEGORIES_SAVE_AS = ""
TAGS_SAVE_AS = ""
AUTHOR_SAVE_AS = ""
CATEGORY_SAVE_AS = ""
TAG_SAVE_AS = ""
INDEX_SAVE_AS = "index.html"

DIRECT_TEMPLATES = ["index"]

DEFAULT_DATE_FORMAT = "%B %-d, %Y"

THEME = "themes/ready1"

DEFAULT_SOCIAL_IMAGE = "og-ready-1.png"

COPYRIGHT_YEAR = datetime.now().year

DISPLAY_PAGES_ON_MENU = False
DISPLAY_CATEGORIES_ON_MENU = False
