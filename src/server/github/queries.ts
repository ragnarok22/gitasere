export const OWNER_QUERY = /* GraphQL */ `
  query Owner($login: String!) {
    repositoryOwner(login: $login) {
      __typename
      login
      avatarUrl(size: 400)
      ... on User {
        name
      }
    }
  }
`;

export const COMMITS_QUERY = /* GraphQL */ `
  query Commits($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        commitContributionsByRepository(maxRepositories: 100) {
          repository {
            id
            nameWithOwner
            isPrivate
            visibility
          }
          contributions(first: 31) {
            pageInfo {
              hasNextPage
            }
            nodes {
              occurredAt
              commitCount
            }
          }
        }
      }
    }
  }
`;

export const LANGUAGES_QUERY = /* GraphQL */ `
  query Languages($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Repository {
        id
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
`;

export const COLLABORATIONS_QUERY = /* GraphQL */ `
  query Collaborations($pullRequests: String!, $issues: String!) {
    pullRequests: search(type: ISSUE, query: $pullRequests, first: 1) {
      issueCount
    }
    issues: search(type: ISSUE, query: $issues, first: 1) {
      issueCount
    }
  }
`;
