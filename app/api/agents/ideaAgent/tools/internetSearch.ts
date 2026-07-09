import { TavilySearch } from "@langchain/tavily";

// Constructed lazily: TavilySearch's constructor throws synchronously if
// TAVILY_API_KEY is unset, which would crash `next build`'s static page-data
// collection (it imports every route module). Deferring construction to
// first use keeps the build green without requiring live API keys.
let _internetSearchTool: TavilySearch | null = null;

export function getInternetSearchTool(): TavilySearch {
  if (!_internetSearchTool) {
    _internetSearchTool = new TavilySearch({
      maxResults: 3,
      topic: "general",
      includeAnswer: false,
      includeRawContent: false,
    });
  }
  return _internetSearchTool;
}
